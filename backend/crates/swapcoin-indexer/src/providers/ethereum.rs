use async_trait::async_trait;
use ethers::providers::{Provider, Ws, Middleware, StreamExt};
use ethers::types::{Block, Transaction, U64, H256, Address, U256};
use std::sync::Arc;

use super::{BlockchainProvider, BlockStream, TxStream};

pub struct EthereumProvider {
    provider: Arc<Provider<Ws>>,
    chain_id: u64,
}

impl EthereumProvider {
    pub async fn new(ws_url: &str) -> anyhow::Result<Self> {
        let provider = Provider::<Ws>::connect(ws_url).await?;
        let provider = Arc::new(provider);
        let chain_id = provider.get_chainid().await?.as_u64();
        
        tracing::info!("Connected to Ethereum chain {}", chain_id);
        
        Ok(Self { provider, chain_id })
    }
}

#[async_trait]
impl BlockchainProvider for EthereumProvider {
    fn chain_id(&self) -> u64 {
        self.chain_id
    }
    
    fn chain_name(&self) -> &str {
        match self.chain_id {
            1 => "ethereum",
            5 => "goerli",
            11155111 => "sepolia",
            137 => "polygon",
            42161 => "arbitrum",
            10 => "optimism",
            _ => "unknown",
        }
    }
    
    async fn get_latest_block_number(&self) -> anyhow::Result<U64> {
        let block_number = self.provider.get_block_number().await?;
        Ok(block_number)
    }
    
    async fn get_block(&self, block_number: U64) -> anyhow::Result<Option<Block<H256>>> {
        let block = self.provider.get_block(block_number).await?;
        Ok(block)
    }
    
    async fn get_transaction_receipt(&self, tx_hash: H256) -> anyhow::Result<Option<ethers::types::TransactionReceipt>> {
        let receipt = self.provider.get_transaction_receipt(tx_hash).await?;
        Ok(receipt)
    }
    
    async fn get_balance(&self, address: Address) -> anyhow::Result<U256> {
        let balance = self.provider.get_balance(address, None).await?;
        Ok(balance)
    }
    
    async fn subscribe_blocks(&self) -> anyhow::Result<Box<dyn BlockStream>> {
        let stream = self.provider.subscribe_blocks().await?;
        Ok(Box::new(EthBlockStream { stream }))
    }
    
    async fn subscribe_pending_txs(&self) -> anyhow::Result<Box<dyn TxStream>> {
        let stream = self.provider.subscribe_pending_txs().await?;
        Ok(Box::new(EthTxStream { stream }))
    }
}

struct EthBlockStream {
    stream: ethers::providers::SubscriptionStream<'static, Ws, Block<H256>>,
}

#[async_trait]
impl BlockStream for EthBlockStream {
    async fn next(&mut self) -> anyhow::Result<Option<Block<H256>>> {
        Ok(self.stream.next().await)
    }
}

struct EthTxStream {
    stream: ethers::providers::SubscriptionStream<'static, Ws, Transaction>,
}

#[async_trait]
impl TxStream for EthTxStream {
    async fn next(&mut self) -> anyhow::Result<Option<Transaction>> {
        Ok(self.stream.next().await)
    }
}
