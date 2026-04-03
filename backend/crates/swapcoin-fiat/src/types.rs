use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FiatQuote {
    pub fiat_currency: String,
    pub crypto_currency: String,
    pub fiat_amount: String,
    pub crypto_amount: String,
    pub exchange_rate: String,
    pub fee_amount: String,
    pub fee_percentage: f64,
    pub network_fee: String,
    pub total_cost: String,
    pub provider: String,
    pub valid_until: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FiatTransaction {
    pub id: String,
    pub user_id: String,
    pub provider: String,
    pub provider_tx_id: String,
    
    // Payment details
    pub fiat_currency: String,
    pub fiat_amount: String,
    pub crypto_currency: String,
    pub crypto_amount: String,
    pub crypto_address: String,
    
    // Status
    pub status: FiatTransactionStatus,
    pub payment_method: PaymentMethod,
    
    // Timestamps
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum FiatTransactionStatus {
    Pending,
    Processing,
    AwaitingPayment,
    PaymentReceived,
    CryptoSent,
    Completed,
    Failed,
    Cancelled,
    Refunded,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PaymentMethod {
    CreditCard,
    DebitCard,
    BankTransfer,
    ApplePay,
    GooglePay,
    Sepa,
}

#[derive(Debug, Clone)]
pub struct FiatPurchaseRequest {
    pub fiat_currency: String,
    pub crypto_currency: String,
    pub fiat_amount: Option<String>,
    pub crypto_amount: Option<String>,
    pub crypto_address: String,
    pub payment_method: PaymentMethod,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaymentProvider {
    pub name: String,
    pub id: String,
    pub supported_fiat: Vec<String>,
    pub supported_crypto: Vec<String>,
    pub payment_methods: Vec<String>,
    pub fee_percentage: f64,
    pub min_amount_usd: f64,
    pub max_amount_usd: f64,
    pub is_active: bool,
}

// Supported fiat currencies
pub const SUPPORTED_FIAT: &[&str] = &["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF"];
