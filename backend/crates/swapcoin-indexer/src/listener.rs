use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{mpsc, RwLock};
use tracing::{info, error, warn};
use ethers::types::{H256, U64, Address};
use sqlx::PgPool;

use crate::providers::BlockchainProvider;

pub struct BlockchainListener {
    providers: HashMap<String, Arc<dyn BlockchainProvider>>,
    db: PgPool,
    redis: redis::Client,
    event_sender: mpsc::Sender<BlockchainEvent>,
}

#[derive(Debug, Clone)]
pub enum BlockchainEvent {
    NewDeposit {
        chain: String,
        tx_hash: H256,
        to_address: String,
        amount: String,
        token: String,
        confirmations: u64,
    },
    DepositConfirmed {
        chain: String,
        tx_hash: H256,
        confirmations: u64,
    },
    TransactionSent {
        chain: String,
        tx_hash: H256,
        order_id: String,
    },
    TransactionConfirmed {
        chain: String,
        tx_hash: H256,
        order_id: String,
        confirmations: u64,
    },
}

impl BlockchainListener {
    pub fn new(
        db: PgPool,
        redis: redis::Client,
    ) -> (Self, mpsc::Receiver<BlockchainEvent>) {
        let (event_sender, event_receiver) = mpsc::channel(1000);
        
        let listener = Self {
            providers: HashMap::new(),
            db,
            redis,
            event_sender,
        };
        
        (listener, event_receiver)
    }
    
    pub fn add_provider(&mut self, name: String, provider: Arc<dyn BlockchainProvider>) {
        self.providers.insert(name, provider);
    }
    
    pub async fn start(&self) -> anyhow::Result<()> {
        info!("Starting blockchain listeners for {} chains", self.providers.len());
        
        let mut handles = vec![];
        
        for (chain_name, provider) in &self.providers {
            let chain = chain_name.clone();
            let provider = Arc::clone(provider);
            let sender = self.event_sender.clone();
            let db = self.db.clone();
            
            let handle = tokio::spawn(async move {
                if let Err(e) = Self::listen_chain(&chain, provider, sender, db).await {
                    error!("Listener for {} failed: {}", chain, e);
                }
            });
            
            handles.push(handle);
        }
        
        // Also start the deposit monitor
        let monitor_handle = tokio::spawn(Self::monitor_pending_deposits(
            self.db.clone(),
            self.event_sender.clone(),
        ));
        
        handles.push(monitor_handle);
        
        // Wait for all listeners
        for handle in handles {
            if let Err(e) = handle.await {
                error!("Listener task failed: {}", e);
            }
        }
        
        Ok(())
    }
    
    async fn listen_chain(
        chain: &str,
        provider: Arc<dyn BlockchainProvider>,
        sender: mpsc::Sender<BlockchainEvent>,
        db: PgPool,
    ) -> anyhow::Result<()> {
        info!("Starting listener for {}", chain);
        
        let mut last_checked_block = provider.get_latest_block_number().await?;
        info!("{} starting from block {}", chain, last_checked_block);
        
        loop {
            tokio::time::sleep(tokio::time::Duration::from_secs(12)).await;
            
            let latest_block = match provider.get_latest_block_number().await {
                Ok(b) => b,
                Err(e) => {
                    warn!("Failed to get latest block for {}: {}", chain, e);
                    continue;
                }
            };
            
            if latest_block <= last_checked_block {
                continue;
            }
            
            // Process new blocks
            for block_num in (last_checked_block.as_u64() + 1)..=latest_block.as_u64() {
                if let Err(e) = Self::process_block(
                    chain,
                    provider.as_ref(),
                    block_num.into(),
                    &sender,
                    &db,
                ).await {
                    warn!("Failed to process block {} for {}: {}", block_num, chain, e);
                }
            }
            
            last_checked_block = latest_block;
        }
    }
    
    async fn process_block(
        chain: &str,
        provider: &dyn BlockchainProvider,
        block_number: U64,
        sender: &mpsc::Sender<BlockchainEvent>,
        db: &PgPool,
    ) -> anyhow::Result<()> {
        let block = match provider.get_block(block_number).await? {
            Some(b) => b,
            None => return Ok(()),
        };
        
        // Get all deposit addresses we're watching
        let addresses: Vec<(String, String)> = sqlx::query_as(
            r#"
            SELECT order_id, deposit_address 
            FROM orders 
            WHERE status = 'PENDING_PAYMENT' 
            AND deposit_tx_hash IS NULL
            "#
        )
        .fetch_all(db)
        .await?;
        
        let address_map: HashMap<String, String> = addresses.into_iter().collect();
        
        // Check each transaction in the block
        if let Some(transactions) = block.transactions.as_ref() {
            for tx_hash in transactions {
                if let Ok(Some(receipt)) = provider.get_transaction_receipt(*tx_hash).await {
                    // Check if this is a deposit to one of our addresses
                    for log in receipt.logs.iter() {
                        let to_address = format!("{:?}", log.address);
                        
                        if let Some(order_id) = address_map.get(&to_address.to_lowercase()) {
                            info!("Detected deposit for order {} in tx {:?}", order_id, tx_hash);
                            
                            // Calculate amount from log data
                            let amount = if log.data.len() >= 32 {
                                let value = ethers::types::U256::from_big_endian(&log.data[0..32]);
                                format!("{}", value)
                            } else {
                                "0".to_string()
                            };
                            
                            let event = BlockchainEvent::NewDeposit {
                                chain: chain.to_string(),
                                tx_hash: *tx_hash,
                                to_address: to_address.clone(),
                                amount,
                                token: "ETH".to_string(), // Should detect from log
                                confirmations: 1,
                            };
                            
                            if let Err(e) = sender.send(event).await {
                                error!("Failed to send event: {}", e);
                            }
                        }
                    }
                }
            }
        }
        
        Ok(())
    }
    
    async fn monitor_pending_deposits(
        db: PgPool,
        sender: mpsc::Sender<BlockchainEvent>,
    ) {
        loop {
            tokio::time::sleep(tokio::time::Duration::from_secs(60)).await;
            
            // Check for deposits waiting for confirmations
            let pending: Vec<(String, String, i32)> = match sqlx::query_as(
                r#"
                SELECT order_id, deposit_tx_hash, deposit_confirmations
                FROM orders
                WHERE status = 'PENDING_PAYMENT'
                AND deposit_tx_hash IS NOT NULL
                AND deposit_confirmations < 6
                "#
            )
            .fetch_all(&db)
            .await {
                Ok(rows) => rows,
                Err(e) => {
                    error!("Failed to query pending deposits: {}", e);
                    continue;
                }
            };
            
            for (order_id, tx_hash, current_confirmations) in pending {
                // In real implementation, check actual confirmations
                let new_confirmations = current_confirmations + 1;
                
                if new_confirmations >= 6 {
                    info!("Deposit confirmed for order {}", order_id);
                    
                    let event = BlockchainEvent::DepositConfirmed {
                        chain: "ethereum".to_string(),
                        tx_hash: tx_hash.parse().unwrap_or(H256::zero()),
                        confirmations: new_confirmations as u64,
                    };
                    
                    if let Err(e) = sender.send(event).await {
                        error!("Failed to send confirmation event: {}", e);
                    }
                }
            }
        }
    }
}
