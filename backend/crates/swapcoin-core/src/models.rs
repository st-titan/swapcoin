use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "order_status", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum OrderStatus {
    Created,
    PendingPayment,
    DepositConfirmed,
    Swapping,
    Sending,
    Completed,
    Expired,
    Refunded,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "privacy_level", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum PrivacyLevel {
    Standard,
    Enhanced,
    Maximum,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "mixing_protocol", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MixingProtocol {
    TornadoCash,
    CoinJoin,
    CoinParty,
    InternalPool,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Order {
    pub id: Uuid,
    pub order_id: String,
    pub status: OrderStatus,
    pub from_currency: String,
    pub from_network: String,
    pub to_currency: String,
    pub to_network: String,
    pub from_amount: String,
    pub to_amount: Option<String>,
    pub exchange_rate: Option<String>,
    pub service_fee: Option<String>,
    pub network_fee: Option<String>,
    pub deposit_address: String,
    pub recipient_address: String,
    pub refund_address: Option<String>,
    pub deposit_tx_hash: Option<String>,
    pub deposit_confirmations: i32,
    pub payout_tx_hash: Option<String>,
    pub payout_confirmations: i32,
    pub created_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub user_id: Option<Uuid>,
    pub affiliate_code: Option<String>,
    pub privacy_level: Option<PrivacyLevel>,
    pub anonymity_score: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Quote {
    pub id: String,
    pub from_currency: String,
    pub from_network: String,
    pub to_currency: String,
    pub to_network: String,
    pub from_amount: String,
    pub to_amount: String,
    pub exchange_rate: String,
    pub service_fee: String,
    pub network_fee: String,
    pub valid_until: i64,
    pub estimated_time_minutes: i32,
    pub provider: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Currency {
    pub symbol: String,
    pub name: String,
    pub network: String,
    pub contract_address: Option<String>,
    pub decimals: i32,
    pub min_amount: String,
    pub max_amount: String,
    pub is_active: bool,
    pub icon_url: String,
    pub price_usd: String,
    pub change_24h: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MixingSession {
    pub session_id: String,
    pub protocol: MixingProtocol,
    pub status: MixingStatus,
    pub deposit_address: String,
    pub deposit_tx_hash: Option<String>,
    pub withdraw_address: Option<String>,
    pub withdraw_tx_hash: Option<String>,
    pub current_anonymity_set: i32,
    pub target_anonymity_set: i32,
    pub progress_percent: i32,
    pub estimated_completion: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "mixing_status", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MixingStatus {
    Pending,
    Deposited,
    Mixing,
    Completed,
    Failed,
    Expired,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateOrderRequest {
    pub from_currency: String,
    pub from_network: Option<String>,
    pub to_currency: String,
    pub to_network: Option<String>,
    pub from_amount: String,
    pub recipient_address: String,
    pub refund_address: Option<String>,
    pub privacy_level: Option<PrivacyLevel>,
    pub min_anonymity_set: Option<i32>,
    pub user_id: Option<Uuid>,
    pub affiliate_code: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateQuoteRequest {
    pub from_currency: String,
    pub from_network: Option<String>,
    pub to_currency: String,
    pub to_network: Option<String>,
    pub amount: String,
    pub rate_type: Option<String>, // "fixed" or "floating"
}
