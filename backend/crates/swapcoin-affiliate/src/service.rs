use sqlx::{PgPool, Row};
use tracing::{info, error};

use crate::types::*;

pub struct AffiliateService {
    db: PgPool,
    base_url: String,
}

impl AffiliateService {
    pub fn new(db: PgPool) -> Self {
        let base_url = std::env::var("APP_BASE_URL")
            .unwrap_or_else(|_| "https://swapcoin.io".to_string());
        
        Self { db, base_url }
    }

    /// Create a new affiliate code for a user
    pub async fn create_affiliate_code(&self, user_id: &str) -> anyhow::Result<String> {
        // Generate unique code
        let mut code = generate_affiliate_code();
        
        // Ensure uniqueness
        loop {
            let exists: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM users WHERE affiliate_code = $1)"
            )
            .bind(&code)
            .fetch_one(&self.db)
            .await?;

            if !exists {
                break;
            }
            code = generate_affiliate_code();
        }

        // Update user with affiliate code
        sqlx::query(
            "UPDATE users SET affiliate_code = $1 WHERE id = $2"
        )
        .bind(&code)
        .bind(user_id)
        .execute(&self.db)
        .await?;

        // Initialize affiliate stats
        sqlx::query(
            "INSERT INTO affiliate_stats (affiliate_code) VALUES ($1) ON CONFLICT DO NOTHING"
        )
        .bind(&code)
        .execute(&self.db)
        .await?;

        info!("Created affiliate code {} for user {}", code, user_id);

        Ok(code)
    }

    /// Track a referral when user creates order with affiliate code
    pub async fn track_referral(
        &self,
        affiliate_code: &str,
        order_id: &str,
        order_amount_usd: f64,
    ) -> anyhow::Result<()> {
        // Get current tier
        let tier: AffiliateTier = sqlx::query_scalar(
            "SELECT current_tier FROM affiliate_stats WHERE affiliate_code = $1"
        )
        .bind(affiliate_code)
        .fetch_optional(&self.db)
        .await?
        .unwrap_or(AffiliateTier::Bronze);

        let commission_rate = tier.commission_rate();
        let commission_amount = order_amount_usd * commission_rate;

        // Create transaction record
        sqlx::query(
            r#"
            INSERT INTO affiliate_transactions 
            (affiliate_code, order_id, order_amount_usd, commission_rate, commission_amount_usd)
            VALUES ($1, $2, $3, $4, $5)
            "#
        )
        .bind(affiliate_code)
        .bind(order_id)
        .bind(order_amount_usd)
        .bind(commission_rate)
        .bind(commission_amount)
        .execute(&self.db)
        .await?;

        info!(
            "Tracked referral for {}: order {}, amount ${:.2}, commission ${:.4}",
            affiliate_code, order_id, order_amount_usd, commission_amount
        );

        Ok(())
    }

    /// Get affiliate stats
    pub async fn get_stats(&self, affiliate_code: &str) -> anyhow::Result<AffiliateStats> {
        let row = sqlx::query(
            r#"
            SELECT 
                affiliate_code,
                total_referrals,
                total_orders,
                total_volume_usd,
                total_commission_usd,
                pending_commission_usd,
                paid_commission_usd,
                current_tier,
                last_referral_at,
                updated_at
            FROM affiliate_stats 
            WHERE affiliate_code = $1
            "#
        )
        .bind(affiliate_code)
        .fetch_one(&self.db)
        .await?;

        let current_tier: AffiliateTier = row.get("current_tier");
        let next_tier = current_tier.next_tier();
        
        let referrals_to_next_tier = next_tier
            .as_ref()
            .map(|t| t.min_referrals() - row.get::<i32, _>("total_referrals"))
            .unwrap_or(0)
            .max(0);

        let progress_percent = if let Some(ref next) = next_tier {
            let current = row.get::<i32, _>("total_referrals");
            let min_next = next.min_referrals();
            let min_current = current_tier.min_referrals();
            let range = min_next - min_current;
            let progress = current - min_current;
            ((progress as f64 / range as f64) * 100.0) as i32
        } else {
            100
        };

        Ok(AffiliateStats {
            affiliate_code: row.get("affiliate_code"),
            total_referrals: row.get("total_referrals"),
            total_orders: row.get("total_orders"),
            total_volume_usd: row.get::<f64, _>("total_volume_usd").to_string(),
            total_commission_usd: row.get::<f64, _>("total_commission_usd").to_string(),
            pending_commission_usd: row.get::<f64, _>("pending_commission_usd").to_string(),
            paid_commission_usd: row.get::<f64, _>("paid_commission_usd").to_string(),
            current_tier: current_tier.clone(),
            commission_rate: current_tier.commission_rate(),
            last_referral_at: row.get("last_referral_at"),
            updated_at: row.get("updated_at"),
            next_tier,
            referrals_to_next_tier,
            progress_percent,
        })
    }

    /// Get affiliate dashboard
    pub async fn get_dashboard(&self, affiliate_code: &str) -> anyhow::Result<AffiliateDashboard> {
        let stats = self.get_stats(affiliate_code).await?;
        
        let recent_transactions = self.get_recent_transactions(affiliate_code, 10).await?;
        let recent_payouts = self.get_recent_payouts(affiliate_code, 5).await?;

        Ok(AffiliateDashboard {
            code: affiliate_code.to_string(),
            referral_link: format!("{}/?ref={}", self.base_url, affiliate_code),
            stats,
            recent_transactions,
            recent_payouts,
        })
    }

    /// Get recent transactions
    pub async fn get_recent_transactions(
        &self,
        affiliate_code: &str,
        limit: i64,
    ) -> anyhow::Result<Vec<AffiliateTransaction>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                id,
                affiliate_code,
                referred_user_id,
                order_id,
                order_amount_usd,
                commission_rate,
                commission_amount_usd,
                status,
                created_at,
                paid_at
            FROM affiliate_transactions 
            WHERE affiliate_code = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#
        )
        .bind(affiliate_code)
        .bind(limit)
        .fetch_all(&self.db)
        .await?;

        let transactions: Vec<AffiliateTransaction> = rows
            .into_iter()
            .map(|r| AffiliateTransaction {
                id: r.get::<uuid::Uuid, _>("id").to_string(),
                affiliate_code: r.get("affiliate_code"),
                referred_user_id: r.get::<Option<uuid::Uuid>, _>("referred_user_id")
                    .map(|u| u.to_string()),
                order_id: r.get::<Option<uuid::Uuid>, _>("order_id")
                    .map(|u| u.to_string()),
                order_amount_usd: r.get::<f64, _>("order_amount_usd").to_string(),
                commission_rate: r.get("commission_rate"),
                commission_amount_usd: r.get::<f64, _>("commission_amount_usd").to_string(),
                status: r.get("status"),
                created_at: r.get("created_at"),
                paid_at: r.get("paid_at"),
            })
            .collect();

        Ok(transactions)
    }

    /// Get recent payouts
    pub async fn get_recent_payouts(
        &self,
        affiliate_code: &str,
        limit: i64,
    ) -> anyhow::Result<Vec<AffiliatePayout>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                id,
                affiliate_code,
                amount_usd,
                currency,
                destination_address,
                status,
                tx_hash,
                requested_at,
                processed_at
            FROM affiliate_payouts 
            WHERE affiliate_code = $1
            ORDER BY requested_at DESC
            LIMIT $2
            "#
        )
        .bind(affiliate_code)
        .bind(limit)
        .fetch_all(&self.db)
        .await?;

        let payouts: Vec<AffiliatePayout> = rows
            .into_iter()
            .map(|r| AffiliatePayout {
                id: r.get::<uuid::Uuid, _>("id").to_string(),
                affiliate_code: r.get("affiliate_code"),
                amount_usd: r.get::<f64, _>("amount_usd").to_string(),
                currency: r.get("currency"),
                destination_address: r.get("destination_address"),
                status: r.get("status"),
                tx_hash: r.get("tx_hash"),
                requested_at: r.get("requested_at"),
                processed_at: r.get("processed_at"),
            })
            .collect();

        Ok(payouts)
    }

    /// Request a payout
    pub async fn request_payout(&self, request: RequestPayout) -> anyhow::Result<String> {
        let amount: f64 = request.amount_usd.parse()?;
        
        // Check available balance
        let available: f64 = sqlx::query_scalar(
            "SELECT pending_commission_usd FROM affiliate_stats WHERE affiliate_code = $1"
        )
        .bind(&request.affiliate_code)
        .fetch_one(&self.db)
        .await?;

        if amount > available {
            anyhow::bail!(
                "Insufficient balance. Available: ${:.2}, Requested: ${:.2}",
                available, amount
            );
        }

        // Create payout record
        let payout_id: uuid::Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO affiliate_payouts 
            (affiliate_code, amount_usd, currency, destination_address)
            VALUES ($1, $2, $3, $4)
            RETURNING id
            "#
        )
        .bind(&request.affiliate_code)
        .bind(amount)
        .bind(&request.currency)
        .bind(&request.destination_address)
        .fetch_one(&self.db)
        .await?;

        // Update stats
        sqlx::query(
            r#"
            UPDATE affiliate_stats 
            SET pending_commission_usd = pending_commission_usd - $1,
                paid_commission_usd = paid_commission_usd + $1
            WHERE affiliate_code = $2
            "#
        )
        .bind(amount)
        .bind(&request.affiliate_code)
        .execute(&self.db)
        .await?;

        info!(
            "Payout requested: {} for ${} to {}",
            payout_id, amount, request.destination_address
        );

        Ok(payout_id.to_string())
    }

    /// Get top affiliates (for admin dashboard)
    pub async fn get_top_affiliates(&self, limit: i64) -> anyhow::Result<Vec<AffiliateStats>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                affiliate_code,
                total_referrals,
                total_orders,
                total_volume_usd,
                total_commission_usd,
                pending_commission_usd,
                paid_commission_usd,
                current_tier,
                last_referral_at,
                updated_at
            FROM affiliate_stats 
            ORDER BY total_commission_usd DESC
            LIMIT $1
            "#
        )
        .bind(limit)
        .fetch_all(&self.db)
        .await?;

        let mut stats = Vec::new();
        
        for row in rows {
            let current_tier: AffiliateTier = row.get("current_tier");
            
            stats.push(AffiliateStats {
                affiliate_code: row.get("affiliate_code"),
                total_referrals: row.get("total_referrals"),
                total_orders: row.get("total_orders"),
                total_volume_usd: row.get::<f64, _>("total_volume_usd").to_string(),
                total_commission_usd: row.get::<f64, _>("total_commission_usd").to_string(),
                pending_commission_usd: row.get::<f64, _>("pending_commission_usd").to_string(),
                paid_commission_usd: row.get::<f64, _>("paid_commission_usd").to_string(),
                current_tier: current_tier.clone(),
                commission_rate: current_tier.commission_rate(),
                last_referral_at: row.get("last_referral_at"),
                updated_at: row.get("updated_at"),
                next_tier: current_tier.next_tier(),
                referrals_to_next_tier: 0,
                progress_percent: 0,
            });
        }

        Ok(stats)
    }
}
