use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PriceQuote {
    pub from_currency: String,
    pub to_currency: String,
    pub from_amount: String,
    pub to_amount: String,
    pub exchange_rate: String,
    pub price_impact: String,
    pub service_fee: String,
    pub network_fee: String,
    pub min_amount: String,
    pub max_amount: String,
    pub provider: String,
    pub valid_until: DateTime<Utc>,
    pub estimated_time_seconds: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AggregatedQuote {
    pub quotes: Vec<PriceQuote>,
    pub best_quote_index: usize,
    pub comparison_time_ms: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TokenInfo {
    pub symbol: String,
    pub name: String,
    pub address: String,
    pub decimals: i32,
    pub chain_id: i32,
    pub logo_url: String,
    pub price_usd: String,
    pub change_24h: String,
    pub volume_24h: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CurrencyPair {
    pub from: String,
    pub to: String,
    pub from_chain: String,
    pub to_chain: String,
}

#[derive(Debug, Clone)]
pub enum RateType {
    Fixed,
    Floating,
}

impl RateType {
    pub fn as_str(&self) -> &'static str {
        match self {
            RateType::Fixed => "fixed",
            RateType::Floating => "floating",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PriceData {
    pub symbol: String,
    pub price_usd: f64,
    pub change_24h: f64,
    pub volume_24h: f64,
    pub last_updated: DateTime<Utc>,
}

#[derive(Debug, Clone)]
pub struct QuoteRequest {
    pub from_currency: String,
    pub to_currency: String,
    pub from_chain: Option<String>,
    pub to_chain: Option<String>,
    pub amount: String,
    pub rate_type: RateType,
    pub recipient_address: Option<String>,
}
