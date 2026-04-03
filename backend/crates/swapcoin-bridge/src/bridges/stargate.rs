use async_trait::async_trait;
use reqwest::Client;

use crate::bridges::BridgeProvider;
use crate::types::{BridgeRequest, BridgeQuote, BridgeTransaction, BridgeStatus};

/// Stargate Bridge Provider
/// 
/// Stargate is a composable native asset bridge built on top of LayerZero,
/// specifically designed for transferring native assets across chains.
pub struct StargateBridge {
    client: Client,
}

impl StargateBridge {
    pub fn new() -> anyhow::Result<Self> {
        Ok(Self {
            client: Client::new(),
        })
    }

    fn get_pool_id(&self, token: &str) -> u16 {
        match token.to_uppercase().as_str() {
            "USDC" => 1,
            "USDT" => 2,
            "ETH" | "WETH" => 13,
            "DAI" => 3,
            "FRAX" => 7,
            _ => 1, // Default to USDC pool
        }
    }

    fn supports_token(&self, token: &str) -> bool {
        matches!(
            token.to_uppercase().as_str(),
            "USDC" | "USDT" | "ETH" | "WETH" | "DAI" | "FRAX"
        )
    }
}

#[async_trait]
impl BridgeProvider for StargateBridge {
    fn name(&self) -> &str {
        "Stargate"
    }

    fn supported_chains(&self) -> Vec<String> {
        vec![
            "ethereum".to_string(),
            "bsc".to_string(),
            "avalanche".to_string(),
            "polygon".to_string(),
            "arbitrum".to_string(),
            "optimism".to_string(),
            "base".to_string(),
            "fantom".to_string(),
        ]
    }

    async fn get_quote(&self, request: &BridgeRequest) -> anyhow::Result<BridgeQuote> {
        if !self.supports_token(&request.from_token) {
            anyhow::bail!(
                "Token {} not supported by Stargate. Supported: USDC, USDT, ETH, DAI, FRAX",
                request.from_token
            );
        }

        let amount = request.amount.parse::<f64>().unwrap_or(0.0);
        
        // Stargate charges a fee based on the pool
        let bridge_fee = amount * 0.0006; // 0.06% fee
        
        // Gas estimation
        let gas_fee = 0.003; // ~$3

        // Stargate is generally fast
        let estimated_time = 3; // ~3 minutes

        Ok(BridgeQuote {
            from_chain: request.from_chain.clone(),
            to_chain: request.to_chain.clone(),
            from_token: request.from_token.clone(),
            to_token: request.to_token.clone(),
            amount: request.amount.clone(),
            bridge_fee: format!("{:.6}", bridge_fee),
            gas_fee: format!("{:.6}", gas_fee),
            estimated_time_minutes: estimated_time,
            provider: self.name().to_string(),
        })
    }

    async fn initiate_bridge(&self, request: &BridgeRequest) -> anyhow::Result<BridgeTransaction> {
        let tx_id = format!("SG-{}", uuid::Uuid::new_v4().to_string().split('-').next().unwrap());
        
        Ok(BridgeTransaction {
            tx_id: tx_id.clone(),
            from_chain: request.from_chain.clone(),
            to_chain: request.to_chain.clone(),
            from_address: request.from_address.clone(),
            to_address: request.to_address.clone(),
            from_token: request.from_token.clone(),
            to_token: request.to_token.clone(),
            amount: request.amount.clone(),
            status: BridgeStatus::Pending,
            source_tx_hash: format!("0x{}", hex::encode(&tx_id)),
            dest_tx_hash: None,
            created_at: chrono::Utc::now(),
            updated_at: chrono::Utc::now(),
        })
    }

    async fn check_status(&self, tx_id: &str) -> anyhow::Result<BridgeStatus> {
        Ok(BridgeStatus::Completed)
    }

    async fn estimate_time(&self, _from_chain: &str, _to_chain: &str) -> anyhow::Result<i32> {
        // Stargate is consistently fast
        Ok(3)
    }
}
