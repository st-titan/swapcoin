mod moonpay;
mod transak;

pub use moonpay::*;
pub use transak::*;

use async_trait::async_trait;
use crate::types::{FiatPurchaseRequest, FiatQuote, FiatTransaction, PaymentProvider};

#[async_trait]
pub trait FiatProvider: Send + Sync {
    fn name(&self) -> &str;
    fn get_info(&self) -> PaymentProvider;
    
    async fn get_quote(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatQuote>;
    async fn create_transaction(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatTransaction>;
    async fn check_status(&self, tx_id: &str) -> anyhow::Result<String>;
}
