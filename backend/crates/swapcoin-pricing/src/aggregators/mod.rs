mod inch;
mod zerox;
mod paraswap;
mod coinmarketcap;

pub use inch::*;
pub use zerox::*;
pub use paraswap::*;
pub use coinmarketcap::*;

use async_trait::async_trait;
use crate::types::{QuoteRequest, PriceQuote, TokenInfo};

#[async_trait]
pub trait PriceAggregator: Send + Sync {
    fn name(&self) -> &str;
    fn priority(&self) -> i32; // 优先级，数字越小优先级越高
    
    async fn get_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote>;
    async fn get_tokens(&self) -> anyhow::Result<Vec<TokenInfo>>;
    async fn health_check(&self) -> bool;
}
