use async_trait::async_trait;
use reqwest::Client;
use std::collections::HashMap;

use crate::bridges::BridgeProvider;
use crate::types::{BridgeRequest, BridgeQuote, BridgeTransaction, BridgeStatus};

/// LayerZero Bridge Provider
/// 
/// LayerZero is an omnichain interoperability protocol that enables
/// direct cross-chain communication between different blockchains.
pub struct LayerZeroBridge {
    client: Client,
    api_key: String,
    base_url: String,
}

impl LayerZeroBridge {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = std::env::var("LAYERZERO_API_KEY")
            .unwrap_or_else(|_| "demo".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
            base_url: "https://api.layerzero.network/v1".to_string(),
        })
    }

    fn chain_id_to_layerzero(&self, chain: &str) -> u16 {
        match chain.to_lowercase().as_str() {
            "ethereum" | "eth" => 101,
            "bsc" | "bnb" => 102,
            "avalanche" | "avax" => 106,
            "polygon" | "matic" => 109,
            "arbitrum" | "arb" => 110,
            "optimism" | "op" => 111,
            "base" => 184,
            "zksync" => 165,
            _ => 101,
        }
    }

    fn get_usdc_address(&self, chain: &str) -> &str {
        match chain.to_lowercase().as_str() {
            "ethereum" => "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            "bsc" => "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
            "polygon" => "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
            "arbitrum" => "0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8",
            "optimism" => "0x7F5c764cBc14f9669B88837ca1490cCa17c31607",
            "avalanche" => "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
            "base" => "0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA",
            _ => "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        }
    }
}

#[async_trait]
impl BridgeProvider for LayerZeroBridge {
    fn name(&self) -> &str {
        "LayerZero"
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
        ]
    }

    async fn get_quote(&self, request: &BridgeRequest) -> anyhow::Result<BridgeQuote> {
        let src_chain_id = self.chain_id_to_layerzero(&request.from_chain);
        let dst_chain_id = self.chain_id_to_layerzero(&request.to_chain);

        // Mock quote calculation - in production, call LayerZero API
        let amount = request.amount.parse::<f64>().unwrap_or(0.0);
        let bridge_fee = amount * 0.001; // 0.1% bridge fee
        let gas_fee = 0.005; // ~$5 in native token

        // Calculate estimated time based on chain pair
        let estimated_time = if request.from_chain == request.to_chain {
            1
        } else {
            self.estimate_time(&request.from_chain, &request.to_chain).await.unwrap_or(10)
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
        // In production, this would:
        // 1. Create a transaction to lock/burn tokens on source chain
        // 2. Submit proof to LayerZero endpoint
        // 3. Return transaction details

        let tx_id = format!("LZ-{}", uuid::Uuid::new_v4().to_string().split('-').next().unwrap());
        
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
        // In production, query LayerZero Scan API
        // https://scan.layerzero.network/
        
        // Mock status progression
        let minutes_since_creation = 5i64; // Would calculate from timestamp
        
        let status = match minutes_since_creation {
            0..=2 => BridgeStatus::Pending,
            3..=5 => BridgeStatus::SourceConfirmed,
            6..=10 => BridgeStatus::Relaying,
            11..=15 => BridgeStatus::DestConfirmed,
            _ => BridgeStatus::Completed,
        };

        Ok(status)
    }

    async fn estimate_time(&self, from_chain: &str, to_chain: &str) -> anyhow::Result<i32> {
        let base_time: i32 = match (from_chain.to_lowercase().as_str(), to_chain.to_lowercase().as_str()) {
            // Same chain - instant
            (a, b) if a == b => 1,
            
            // Ethereum to L2s
            ("ethereum", "arbitrum") => 15,
            ("ethereum", "optimism") => 15,
            ("ethereum", "base") => 15,
            ("ethereum", "zksync") => 15,
            
            // L2s to Ethereum
            ("arbitrum", "ethereum") => 7 * 24 * 60, // ~7 days withdrawal
            ("optimism", "ethereum") => 7 * 24 * 60,
            ("base", "ethereum") => 7 * 24 * 60,
            
            // L2 to L2
            ("arbitrum", "optimism") => 20,
            ("arbitrum", "base") => 20,
            ("optimism", "arbitrum") => 20,
            ("optimism", "base") => 20,
            ("base", "arbitrum") => 20,
            ("base", "optimism") => 20,
            
            // Other EVM chains
            ("ethereum", "polygon") => 20,
            ("polygon", "ethereum") => 60,
            ("ethereum", "bsc") => 15,
            ("bsc", "ethereum") => 15,
            ("ethereum", "avalanche") => 15,
            ("avalanche", "ethereum") => 15,
            
            // Default
            _ => 30,
        };

        Ok(base_time)
    }
}
