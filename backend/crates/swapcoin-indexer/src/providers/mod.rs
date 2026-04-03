use async_trait::async_trait;
use ethers::types::{Transaction, Block, U64, H256, Address, U256};

#[async_trait]
pub trait BlockchainProvider: Send + Sync {
    fn chain_id(&self) -> u64;
    fn chain_name(&self) -> &str;
    
    async fn get_latest_block_number(&self) -> anyhow::Result<U64>;
    async fn get_block(&self, block_number: U64) -> anyhow::Result<Option<Block<H256>>>;
    async fn get_transaction_receipt(&self, tx_hash: H256) -> anyhow::Result<Option<ethers::types::TransactionReceipt>>;
    async fn get_balance(&self, address: Address) -> anyhow::Result<U256>;
    
    async fn subscribe_blocks(&self) -> anyhow::Result<Box<dyn BlockStream>>;
    async fn subscribe_pending_txs(&self) -> anyhow::Result<Box<dyn TxStream>>;
}

#[async_trait]
pub trait BlockStream: Send {
    async fn next(&mut self) -> anyhow::Result<Option<Block<H256>>>;
}

#[async_trait]
pub trait TxStream: Send {
    async fn next(&mut self) -> anyhow::Result<Option<Transaction>>;
}

pub mod ethereum;
pub mod bitcoin;

pub use ethereum::EthereumProvider;
pub use bitcoin::BitcoinProvider;
