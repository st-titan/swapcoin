use sqlx::PgPool;
use tracing::{info, error};
use crate::listener::BlockchainEvent;
use swapcoin_core::{OrderStatus, SwapCoinError};

pub struct EventHandler {
    db: PgPool,
}

impl EventHandler {
    pub fn new(db: PgPool) -> Self {
        Self { db }
    }
    
    pub async fn handle_event(&self, event: BlockchainEvent) -> Result<(), SwapCoinError> {
        match event {
            BlockchainEvent::NewDeposit { chain, tx_hash, to_address, amount, token, confirmations } => {
                self.handle_new_deposit(chain, tx_hash, to_address, amount, token, confirmations).await
            }
            BlockchainEvent::DepositConfirmed { chain, tx_hash, confirmations } => {
                self.handle_deposit_confirmed(chain, tx_hash, confirmations).await
            }
            BlockchainEvent::TransactionSent { chain, tx_hash, order_id } => {
                self.handle_transaction_sent(chain, tx_hash, order_id).await
            }
            BlockchainEvent::TransactionConfirmed { chain, tx_hash, order_id, confirmations } => {
                self.handle_transaction_confirmed(chain, tx_hash, order_id, confirmations).await
            }
        }
    }
    
    async fn handle_new_deposit(
        &self,
        _chain: String,
        tx_hash: ethers::types::H256,
        to_address: String,
        amount: String,
        _token: String,
        confirmations: u64,
    ) -> Result<(), SwapCoinError> {
        info!("Processing new deposit to {}: {} ETH", to_address, amount);
        
        // Find order by deposit address
        let order = sqlx::query_as::<_, swapcoin_core::Order>(
            "SELECT * FROM orders WHERE deposit_address = $1 AND status = 'PENDING_PAYMENT'"
        )
        .bind(&to_address.to_lowercase())
        .fetch_optional(&self.db)
        .await
        .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        if let Some(order) = order {
            // Update order with deposit info
            sqlx::query(
                r#"
                UPDATE orders 
                SET deposit_tx_hash = $1, 
                    deposit_confirmations = $2,
                    status = CASE WHEN $2 >= 6 THEN 'DEPOSIT_CONFIRMED'::order_status ELSE status END
                WHERE order_id = $3
                "#
            )
            .bind(format!("{:?}", tx_hash))
            .bind(confirmations as i32)
            .bind(&order.order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
            
            info!("Updated order {} with deposit tx {}", order.order_id, tx_hash);
            
            // If enough confirmations, trigger swap
            if confirmations >= 6 {
                self.trigger_swap(&order.order_id).await?;
            }
        } else {
            warn!("No pending order found for deposit address {}", to_address);
        }
        
        Ok(())
    }
    
    async fn handle_deposit_confirmed(
        &self,
        _chain: String,
        tx_hash: ethers::types::H256,
        confirmations: u64,
    ) -> Result<(), SwapCoinError> {
        info!("Deposit confirmed: {} with {} confirmations", tx_hash, confirmations);
        
        // Find and update order
        let order = sqlx::query_as::<_, swapcoin_core::Order>(
            "SELECT * FROM orders WHERE deposit_tx_hash = $1"
        )
        .bind(format!("{:?}", tx_hash))
        .fetch_optional(&self.db)
        .await
        .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        if let Some(order) = order {
            if order.status != OrderStatus::DepositConfirmed && order.status != OrderStatus::Swapping {
                sqlx::query(
                    "UPDATE orders SET status = 'DEPOSIT_CONFIRMED'::order_status, deposit_confirmations = $1 WHERE order_id = $2"
                )
                .bind(confirmations as i32)
                .bind(&order.order_id)
                .execute(&self.db)
                .await
                .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
                
                self.trigger_swap(&order.order_id).await?;
            }
        }
        
        Ok(())
    }
    
    async fn handle_transaction_sent(
        &self,
        _chain: String,
        tx_hash: ethers::types::H256,
        order_id: String,
    ) -> Result<(), SwapCoinError> {
        info!("Payout transaction sent for order {}: {}", order_id, tx_hash);
        
        sqlx::query(
            r#"
            UPDATE orders 
            SET payout_tx_hash = $1, 
                status = 'SENDING'::order_status
            WHERE order_id = $2
            "#
        )
        .bind(format!("{:?}", tx_hash))
        .bind(&order_id)
        .execute(&self.db)
        .await
        .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        Ok(())
    }
    
    async fn handle_transaction_confirmed(
        &self,
        _chain: String,
        tx_hash: ethers::types::H256,
        order_id: String,
        confirmations: u64,
    ) -> Result<(), SwapCoinError> {
        info!("Payout confirmed for order {}: {} ({} confs)", order_id, tx_hash, confirmations);
        
        if confirmations >= 6 {
            sqlx::query(
                r#"
                UPDATE orders 
                SET status = 'COMPLETED'::order_status,
                    completed_at = NOW(),
                    payout_confirmations = $1
                WHERE order_id = $2
                "#
            )
            .bind(confirmations as i32)
            .bind(&order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
            
            // Trigger affiliate commission
            self.process_affiliate_commission(&order_id).await?;
            
            // Trigger loyalty points
            self.process_loyalty_points(&order_id).await?;
        }
        
        Ok(())
    }
    
    async fn trigger_swap(&self, order_id: &str) -> Result<(), SwapCoinError> {
        info!("Triggering swap for order {}", order_id);
        
        // Update status to swapping
        sqlx::query("UPDATE orders SET status = 'SWAPPING'::order_status WHERE order_id = $1")
            .bind(order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        // In production, this would:
        // 1. Call 1inch/0x to execute the swap
        // 2. Handle the DEX interaction
        // 3. Update order with swap results
        
        // For now, simulate swap completion
        tokio::time::sleep(tokio::time::Duration::from_secs(5)).await;
        
        sqlx::query("UPDATE orders SET status = 'SENDING'::order_status WHERE order_id = $1")
            .bind(order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        // Trigger payout
        self.trigger_payout(order_id).await?;
        
        Ok(())
    }
    
    async fn trigger_payout(&self, order_id: &str) -> Result<(), SwapCoinError> {
        info!("Triggering payout for order {}", order_id);
        
        // In production:
        // 1. Build transaction to send funds to recipient
        // 2. Sign with wallet service
        // 3. Broadcast to network
        // 4. Monitor confirmations
        
        Ok(())
    }
    
    async fn process_affiliate_commission(&self, order_id: &str) -> Result<(), SwapCoinError> {
        let order = sqlx::query_as::<_, swapcoin_core::Order>(
            "SELECT * FROM orders WHERE order_id = $1"
        )
        .bind(order_id)
        .fetch_optional(&self.db)
        .await
        .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        if let Some(order) = order {
            if let Some(affiliate_code) = order.affiliate_code {
                info!("Processing affiliate commission for {} on order {}", affiliate_code, order_id);
                
                // Get affiliate tier and calculate commission
                let affiliate = sqlx::query(
                    "SELECT current_tier FROM affiliate_stats WHERE affiliate_code = $1"
                )
                .bind(&affiliate_code)
                .fetch_optional(&self.db)
                .await
                .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
                
                if affiliate.is_some() {
                    // Calculate and record commission
                    // This would call affiliate service
                }
            }
        }
        
        Ok(())
    }
    
    async fn process_loyalty_points(&self, order_id: &str) -> Result<(), SwapCoinError> {
        info!("Processing loyalty points for order {}", order_id);
        
        // In production, calculate cashback based on order amount and user tier
        // Then update loyalty account
        
        Ok(())
    }
}
