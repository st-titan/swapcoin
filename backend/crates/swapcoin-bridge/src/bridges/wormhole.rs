use async_trait::async_trait;
use reqwest::Client;

use crate::bridges::BridgeProvider;
use crate::types::{BridgeRequest, BridgeQuote, BridgeTransaction, BridgeStatus};

/// Wormhole Bridge Provider
/// 
/// Wormhole is a generic message passing protocol that enables
/// communication between different blockchains including Solana.
pub struct WormholeBridge {
    client: Client,
    api_url: String,
}

impl WormholeBridge {
    pub fn new() -> anyhow::Result<Self> {
        Ok(Self {
            client: Client::new(),
            api_url: "https://api.wormholescan.io".to_string(),
        })
    }

    fn chain_id_to_wormhole(&self, chain: &str) -> u16 {
        match chain.to_lowercase().as_str() {
            "solana" => 1,
            "ethereum" | "eth" => 2,
            "bsc" | "bnb" => 4,
            "polygon" | "matic" => 5,
            "avalanche" | "avax" => 6,
            "arbitrum" | "arb" => 23,
            "optimism" | "op" => 24,
            "base" => 30,
            "zksync" => 34,
            _ => 2,
        }
    }

    fn is_supported(&self, chain: &str) -> bool {
        matches!(
            chain.to_lowercase().as_str(),
            "solana" | "ethereum" | "bsc" | "polygon" | 
            "avalanche" | "arbitrum" | "optimism" | "base"
        )
    }
}

#[async_trait]
impl BridgeProvider for WormholeBridge {
    fn name(&self) -> &str {
        "Wormhole"
    }

    fn supported_chains(&self) -> Vec<String> {
        vec![
            "solana".to_string(),
            "ethereum".to_string(),
            "bsc".to_string(),
            "polygon".to_string(),
            "avalanche".to_string(),
            "arbitrum".to_string(),
            "optimism".to_string(),
            "base".to_string(),
        ]
    }

    async fn get_quote(&self, request: &BridgeRequest) -> anyhow::Result<BridgeQuote> {
        if !self.is_supported(&request.from_chain) || !self.is_supported(&request.to_chain) {
            anyhow::bail!("One or more chains not supported by Wormhole");
        }

        let amount = request.amount.parse::<f64>().unwrap_or(0.0);
        
        // Wormhole fee structure
        let bridge_fee = match request.from_chain.to_lowercase().as_str() {
            "solana" => 0.0001, // Very low on Solana
            _ => amount * 0.0005, // 0.05% on EVM chains
        };

        // Gas estimation varies by chain
        let gas_fee = match (request.from_chain.to_lowercase().as_str(), request.to_chain.to_lowercase().as_str()) {
            ("solana", _) => 0.00001, // ~$0.01
            (_, "solana") => 0.001,   // ~$1
            _ => 0.005,               // ~$5
        };

        let estimated_time = if request.from_chain.to_lowercase() == "solana" 
            || request.to_chain.to_lowercase() == "solana" {
            1 // Very fast with Solana
        } else {
            15 // EVM to EVM
        };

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
        let tx_id = format!("WH-{}", uuid::Uuid::new_v4().to_string().split('-').next().unwrap());
        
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
        // In production, query Wormhole Scan API
        // https://api.wormholescan.io/v1/operations/
        
        // Mock status
        Ok(BridgeStatus::Completed)
    }

    async fn estimate_time(&self, from_chain: &str, to_chain: &str) -> anyhow::Result<i32> {
        let time = match (from_chain.to_lowercase().as_str(), to_chain.to_lowercase().as_str()) {
            // Solana is fast
            ("solana", _) => 1,
            (_, "solana") => 1,
            
            // EVM to EVM
            _ => 15,
        };

        Ok(time)
    }
}
