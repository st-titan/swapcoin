use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use sqlx::Type;

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[sqlx(type_name = "affiliate_tier", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AffiliateTier {
    Bronze,
    Silver,
    Gold,
    Platinum,
    Diamond,
}

impl AffiliateTier {
    pub fn commission_rate(&self) -> f64 {
        match self {
            AffiliateTier::Bronze => 0.0025,    // 0.25%
            AffiliateTier::Silver => 0.0030,    // 0.30%
            AffiliateTier::Gold => 0.0040,      // 0.40%
            AffiliateTier::Platinum => 0.0050,  // 0.50%
            AffiliateTier::Diamond => 0.0075,   // 0.75%
        }
    }

    pub fn min_referrals(&self) -> i32 {
        match self {
            AffiliateTier::Bronze => 0,
            AffiliateTier::Silver => 10,
            AffiliateTier::Gold => 50,
            AffiliateTier::Platinum => 200,
            AffiliateTier::Diamond => 500,
        }
    }

    pub fn next_tier(&self) -> Option<Self> {
        match self {
            AffiliateTier::Bronze => Some(AffiliateTier::Silver),
            AffiliateTier::Silver => Some(AffiliateTier::Gold),
            AffiliateTier::Gold => Some(AffiliateTier::Platinum),
            AffiliateTier::Platinum => Some(AffiliateTier::Diamond),
            AffiliateTier::Diamond => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AffiliateStats {
    pub affiliate_code: String,
    pub total_referrals: i32,
    pub total_orders: i32,
    pub total_volume_usd: String,
    pub total_commission_usd: String,
    pub pending_commission_usd: String,
    pub paid_commission_usd: String,
    pub current_tier: AffiliateTier,
    pub commission_rate: f64,
    pub last_referral_at: Option<DateTime<Utc>>,
    pub updated_at: DateTime<Utc>,
    
    // Progress to next tier
    pub next_tier: Option<AffiliateTier>,
    pub referrals_to_next_tier: i32,
    pub progress_percent: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AffiliateTransaction {
    pub id: String,
    pub affiliate_code: String,
    pub referred_user_id: Option<String>,
    pub order_id: Option<String>,
    pub order_amount_usd: String,
    pub commission_rate: f64,
    pub commission_amount_usd: String,
    pub status: String, // PENDING, CONFIRMED, PAID
    pub created_at: DateTime<Utc>,
    pub paid_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AffiliatePayout {
    pub id: String,
    pub affiliate_code: String,
    pub amount_usd: String,
    pub currency: String,
    pub destination_address: String,
    pub status: String, // PENDING, PROCESSING, COMPLETED, FAILED
    pub tx_hash: Option<String>,
    pub requested_at: DateTime<Utc>,
    pub processed_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateAffiliateCodeRequest {
    pub user_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AffiliateDashboard {
    pub code: String,
    pub referral_link: String,
    pub stats: AffiliateStats,
    pub recent_transactions: Vec<AffiliateTransaction>,
    pub recent_payouts: Vec<AffiliatePayout>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RequestPayout {
    pub affiliate_code: String,
    pub amount_usd: String,
    pub currency: String,
    pub destination_address: String,
}

/// Generate a random affiliate code
pub fn generate_affiliate_code() -> String {
    use rand::Rng;
    const CHARSET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut rng = rand::thread_rng();
    
    (0..8)
        .map(|_| {
            let idx = rng.gen_range(0..CHARSET.len());
            CHARSET[idx] as char
        })
        .collect()
}
