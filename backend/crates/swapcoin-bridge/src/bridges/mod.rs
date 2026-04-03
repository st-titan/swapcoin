mod layerzero;
mod wormhole;
mod stargate;

pub use layerzero::*;
pub use wormhole::*;
pub use stargate::*;

use async_trait::async_trait;
use crate::types::{BridgeRequest, BridgeQuote, BridgeTransaction, BridgeStatus};

#[async_trait]
pub trait BridgeProvider: Send + Sync {
    fn name(&self) -> &str;
    fn supported_chains(&self) -> Vec<String>;
    
    async fn get_quote(&self, request: &BridgeRequest) -> anyhow::Result<BridgeQuote>;
    async fn initiate_bridge(&self, request: &BridgeRequest) -> anyhow::Result<BridgeTransaction>;
    async fn check_status(&self, tx_id: &str) -> anyhow::Result<BridgeStatus>;
    async fn estimate_time(&self, from_chain: &str, to_chain: &str) -> anyhow::Result<i32>;
}
