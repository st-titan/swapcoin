use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BridgeQuote {
    pub from_chain: String,
    pub to_chain: String,
    pub from_token: String,
    pub to_token: String,
    pub amount: String,
    pub bridge_fee: String,
    pub gas_fee: String,
    pub estimated_time_minutes: i32,
    pub provider: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BridgeTransaction {
    pub tx_id: String,
    pub from_chain: String,
    pub to_chain: String,
    pub from_address: String,
    pub to_address: String,
    pub from_token: String,
    pub to_token: String,
    pub amount: String,
    pub status: BridgeStatus,
    pub source_tx_hash: String,
    pub dest_tx_hash: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "bridge_status", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum BridgeStatus {
    Pending,
    SourceConfirmed,
    Relaying,
    DestConfirmed,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChainInfo {
    pub chain_id: u64,
    pub name: String,
    pub symbol: String,
    pub rpc_url: String,
    pub explorer_url: String,
    pub is_active: bool,
}

#[derive(Debug, Clone)]
pub struct BridgeRequest {
    pub from_chain: String,
    pub to_chain: String,
    pub from_token: String,
    pub to_token: String,
    pub amount: String,
    pub from_address: String,
    pub to_address: String,
}

// Supported chains
pub const SUPPORTED_CHAINS: &[(&str, u64, &str)] = &[
    ("ethereum", 1, "ETH"),
    ("bsc", 56, "BSC"),
    ("polygon", 137, "POLYGON"),
    ("arbitrum", 42161, "ARBITRUM"),
    ("optimism", 10, "OPTIMISM"),
    ("avalanche", 43114, "AVALANCHE"),
    ("base", 8453, "BASE"),
    ("zksync", 324, "ZKSYNC"),
    ("solana", 0, "SOLANA"), // Special handling for non-EVM
];
