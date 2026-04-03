use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use sqlx::Type;

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[sqlx(type_name = "loyalty_tier", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LoyaltyTier {
    None,
    Member,
    Silver,
    Gold,
    Platinum,
    Diamond,
}

impl LoyaltyTier {
    pub fn cashback_rate(&self) -> f64 {
        match self {
            LoyaltyTier::None => 0.0,
            LoyaltyTier::Member => 0.0005,   // 0.05%
            LoyaltyTier::Silver => 0.0010,   // 0.10%
            LoyaltyTier::Gold => 0.0020,     // 0.20%
            LoyaltyTier::Platinum => 0.0030, // 0.30%
            LoyaltyTier::Diamond => 0.0050,  // 0.50%
        }
    }

    pub fn fee_discount(&self) -> f64 {
        match self {
            LoyaltyTier::None => 0.0,
            LoyaltyTier::Member => 0.0,
            LoyaltyTier::Silver => 0.0005,   // 0.05%
            LoyaltyTier::Gold => 0.0010,     // 0.10%
            LoyaltyTier::Platinum => 0.0015, // 0.15%
            LoyaltyTier::Diamond => 0.0025,  // 0.25%
        }
    }

    pub fn min_points(&self) -> f64 {
        match self {
            LoyaltyTier::None => 0.0,
            LoyaltyTier::Member => 1.0,
            LoyaltyTier::Silver => 1000.0,
            LoyaltyTier::Gold => 5000.0,
            LoyaltyTier::Platinum => 20000.0,
            LoyaltyTier::Diamond => 50000.0,
        }
    }

    pub fn next_tier(&self) -> Option<Self> {
        match self {
            LoyaltyTier::None => Some(LoyaltyTier::Member),
            LoyaltyTier::Member => Some(LoyaltyTier::Silver),
            LoyaltyTier::Silver => Some(LoyaltyTier::Gold),
            LoyaltyTier::Gold => Some(LoyaltyTier::Platinum),
            LoyaltyTier::Platinum => Some(LoyaltyTier::Diamond),
            LoyaltyTier::Diamond => None,
        }
    }

    pub fn tier_name(&self) -> &'static str {
        match self {
            LoyaltyTier::None => "None",
            LoyaltyTier::Member => "Member",
            LoyaltyTier::Silver => "Silver",
            LoyaltyTier::Gold => "Gold",
            LoyaltyTier::Platinum => "Platinum",
            LoyaltyTier::Diamond => "Diamond",
        }
    }

    pub fn benefits(&self) -> Vec<&'static str> {
        match self {
            LoyaltyTier::None => vec![],
            LoyaltyTier::Member => vec![
                "0.05% cashback on all swaps",
                "Access to rewards catalog",
            ],
            LoyaltyTier::Silver => vec![
                "0.10% cashback on all swaps",
                "0.05% fee discount",
                "Access to Silver rewards",
            ],
            LoyaltyTier::Gold => vec![
                "0.20% cashback on all swaps",
                "0.10% fee discount",
                "Priority support",
                "Access to Gold rewards",
            ],
            LoyaltyTier::Platinum => vec![
                "0.30% cashback on all swaps",
                "0.15% fee discount",
                "VIP support",
                "Early access to new features",
            ],
            LoyaltyTier::Diamond => vec![
                "0.50% cashback on all swaps",
                "0.25% fee discount",
                "Dedicated account manager",
                "Custom swap limits",
                "Exclusive events access",
            ],
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoyaltyAccount {
    pub user_id: String,
    pub total_points: String,
    pub available_points: String,
    pub redeemed_points: String,
    pub current_tier: LoyaltyTier,
    pub lifetime_swaps: i32,
    pub lifetime_volume_usd: String,
    pub tier_discount_used_this_month: String,
    pub tier_discount_reset_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PointsTransaction {
    pub id: String,
    pub user_id: String,
    pub transaction_type: String, // EARN, REDEEM, BONUS, ADJUSTMENT, TIER_UPGRADE
    pub points: String,
    pub points_usd_value: Option<String>,
    pub order_id: Option<String>,
    pub description: String,
    pub metadata: Option<serde_json::Value>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CashbackTransaction {
    pub id: String,
    pub user_id: String,
    pub order_id: String,
    pub order_amount_usd: String,
    pub cashback_rate: f64,
    pub cashback_amount_usd: String,
    pub cashback_points: String,
    pub status: String, // PENDING, CONFIRMED, PAID
    pub created_at: DateTime<Utc>,
    pub paid_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoyaltyReward {
    pub id: String,
    pub name: String,
    pub description: String,
    pub reward_type: String, // FEE_DISCOUNT, CASHBACK_BOOST, MERCHANDISE, SERVICE
    pub points_cost: String,
    pub tier_required: Option<LoyaltyTier>,
    pub discount_percent: f64,
    pub boost_multiplier: f64,
    pub is_active: bool,
    pub stock_remaining: Option<i32>,
    pub total_redeemed: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoyaltyRedemption {
    pub id: String,
    pub user_id: String,
    pub reward_id: String,
    pub reward_name: String,
    pub points_spent: String,
    pub status: String, // ACTIVE, USED, EXPIRED
    pub used_at: Option<DateTime<Utc>>,
    pub expires_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoyaltyDashboard {
    pub account: LoyaltyAccount,
    pub tier_progress: TierProgress,
    pub recent_transactions: Vec<PointsTransaction>,
    pub recent_cashback: Vec<CashbackTransaction>,
    pub active_rewards: Vec<LoyaltyRedemption>,
    pub available_rewards: Vec<LoyaltyReward>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TierProgress {
    pub current_tier: LoyaltyTier,
    pub next_tier: Option<LoyaltyTier>,
    pub current_points: f64,
    pub points_for_next_tier: f64,
    pub points_needed: f64,
    pub progress_percent: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedeemRewardRequest {
    pub user_id: String,
    pub reward_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PointsEarnRequest {
    pub user_id: String,
    pub points: f64,
    pub description: String,
    pub metadata: Option<serde_json::Value>,
}
