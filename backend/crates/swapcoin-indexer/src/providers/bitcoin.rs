use async_trait::async_trait;
use ethers::types::{Block, Transaction, U64, H256, Address, U256};
use ethers::types::H160;

use super::{BlockchainProvider, BlockStream, TxStream};

pub struct BitcoinProvider {
    rpc_url: String,
    client: reqwest::Client,
}

impl BitcoinProvider {
    pub fn new(rpc_url: &str) -> Self {
        Self {
            rpc_url: rpc_url.to_string(),
            client: reqwest::Client::new(),
        }
    }
    
    async fn call_rpc(&self, method: &str, params: Vec<serde_json::Value>) -> anyhow::Result<serde_json::Value> {
        let request = serde_json::json!({
            "jsonrpc": "2.0",
            "method": method,
            "params": params,
            "id": 1
        });
        
        let response = self.client
            .post(&self.rpc_url)
            .json(&request)
            .send()
            .await?;
        
        let result: serde_json::Value = response.json().await?;
        Ok(result["result"].clone())
    }
}

#[async_trait]
impl BlockchainProvider for BitcoinProvider {
    fn chain_id(&self) -> u64 {
        0 // Bitcoin doesn't use chain ID like Ethereum
    }
    
    fn chain_name(&self) -> &str {
        "bitcoin"
    }
    
    async fn get_latest_block_number(&self) -> anyhow::Result<U64> {
        let result = self.call_rpc("getblockcount", vec![]).await?;
        let block_number = result.as_u64().unwrap_or(0);
        Ok(block_number.into())
    }
    
    async fn get_block(&self, block_number: U64) -> anyhow::Result<Option<Block<H256>>> {
        let hash = self.call_rpc("getblockhash", vec![block_number.as_u64().into()]).await?;
        let _block = self.call_rpc("getblock", vec![hash, 1.into()]).await?;
        
        // Convert Bitcoin block to Ethereum Block format (simplified)
        Ok(Some(Block {
            hash: Some(H256::zero()),
            parent_hash: H256::zero(),
            uncles_hash: H256::zero(),
            author: Some(Address::zero()),
            state_root: H256::zero(),
            transactions_root: H256::zero(),
            receipts_root: H256::zero(),
            number: Some(block_number),
            gas_used: U256::zero(),
            gas_limit: U256::zero(),
            extra_data: ethers::types::Bytes::default(),
            logs_bloom: None,
            timestamp: U256::from(chrono::Utc::now().timestamp() as u64),
            difficulty: U256::zero(),
            total_difficulty: None,
            seal_fields: vec![],
            uncles: vec![],
            transactions: vec![],
            size: None,
            mix_hash: None,
            nonce: None,
            base_fee_per_gas: None,
            withdrawals_root: None,
            withdrawals: None,
        }))
    }
    
    async fn get_transaction_receipt(&self, _tx_hash: H256) -> anyhow::Result<Option<ethers::types::TransactionReceipt>> {
        // Bitcoin doesn't have receipts like Ethereum
        Ok(None)
    }
    
    async fn get_balance(&self, _address: Address) -> anyhow::Result<U256> {
        // Would need to track UTXOs for Bitcoin
        Ok(U256::zero())
    }
    
    async fn subscribe_blocks(&self) -> anyhow::Result<Box<dyn BlockStream>> {
        // Bitcoin Core doesn't have WebSocket subscriptions
        // Would need to poll or use ZMQ
        anyhow::bail!("WebSocket subscriptions not supported for Bitcoin")
    }
    
    async fn subscribe_pending_txs(&self) -> anyhow::Result<Box<dyn TxStream>> {
        anyhow::bail!("WebSocket subscriptions not supported for Bitcoin")
    }
}

// Stub implementations for Bitcoin
struct BtcBlockStream;

#[async_trait]
impl BlockStream for BtcBlockStream {
    async fn next(&mut self) -> anyhow::Result<Option<Block<H256>>> {
        Ok(None)
    }
}

struct BtcTxStream;

#[async_trait]
impl TxStream for BtcTxStream {
    async fn next(&mut self) -> anyhow::Result<Option<Transaction>> {
        Ok(None)
    }
}
