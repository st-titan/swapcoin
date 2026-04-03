use sqlx::{PgPool, Row};
use tracing::{info, error};

use crate::types::*;

pub struct LoyaltyService {
    db: PgPool,
}

impl LoyaltyService {
    pub fn new(db: PgPool) -> Self {
        Self { db }
    }

    /// Get or create loyalty account for user
    pub async fn get_or_create_account(&self, user_id: &str) -> anyhow::Result<LoyaltyAccount> {
        // Try to get existing account
        let account = sqlx::query(
            r#"
            SELECT 
                user_id,
                total_points,
                available_points,
                redeemed_points,
                current_tier,
                lifetime_swaps,
                lifetime_volume_usd,
                tier_discount_used_this_month,
                tier_discount_reset_at,
                created_at,
                updated_at
            FROM loyalty_accounts 
            WHERE user_id = $1
            "#
        )
        .bind(user_id)
        .fetch_optional(&self.db)
        .await?;

        if let Some(row) = account {
            return Ok(LoyaltyAccount {
                user_id: row.get::<uuid::Uuid, _>("user_id").to_string(),
                total_points: row.get::<f64, _>("total_points").to_string(),
                available_points: row.get::<f64, _>("available_points").to_string(),
                redeemed_points: row.get::<f64, _>("redeemed_points").to_string(),
                current_tier: row.get("current_tier"),
                lifetime_swaps: row.get("lifetime_swaps"),
                lifetime_volume_usd: row.get::<f64, _>("lifetime_volume_usd").to_string(),
                tier_discount_used_this_month: row.get::<f64, _>("tier_discount_used_this_month").to_string(),
                tier_discount_reset_at: row.get("tier_discount_reset_at"),
                created_at: row.get("created_at"),
                updated_at: row.get("updated_at"),
            });
        }

        // Create new account
        sqlx::query(
            "INSERT INTO loyalty_accounts (user_id) VALUES ($1)"
        )
        .bind(user_id)
        .execute(&self.db)
        .await?;

        info!("Created loyalty account for user {}", user_id);

        // Return new account
        self.get_or_create_account(user_id).await
    }

    /// Get loyalty dashboard
    pub async fn get_dashboard(&self, user_id: &str) -> anyhow::Result<LoyaltyDashboard> {
        let account = self.get_or_create_account(user_id).await?;
        let tier_progress = self.calculate_tier_progress(&account).await?;
        let recent_transactions = self.get_recent_transactions(user_id, 10).await?;
        let recent_cashback = self.get_recent_cashback(user_id, 5).await?;
        let active_rewards = self.get_active_rewards(user_id).await?;
        let available_rewards = self.get_available_rewards(&account).await?;

        Ok(LoyaltyDashboard {
            account,
            tier_progress,
            recent_transactions,
            recent_cashback,
            active_rewards,
            available_rewards,
        })
    }

    /// Calculate tier progress
    async fn calculate_tier_progress(&self, account: &LoyaltyAccount) -> anyhow::Result<TierProgress> {
        let current_points: f64 = account.total_points.parse()?;
        let current_tier = account.current_tier.clone();
        
        let next_tier = current_tier.next_tier();
        
        let (points_for_next, points_needed, progress) = if let Some(ref next) = next_tier {
            let next_min = next.min_points();
            let current_min = current_tier.min_points();
            let range = next_min - current_min;
            let progress_points = current_points - current_min;
            
            (
                next_min,
                (next_min - current_points).max(0.0),
                ((progress_points / range) * 100.0).min(100.0) as i32,
            )
        } else {
            (current_points, 0.0, 100)
        };

        Ok(TierProgress {
            current_tier,
            next_tier,
            current_points,
            points_for_next_tier: points_for_next,
            points_needed,
            progress_percent: progress,
        })
    }

    /// Get recent points transactions
    pub async fn get_recent_transactions(
        &self,
        user_id: &str,
        limit: i64,
    ) -> anyhow::Result<Vec<PointsTransaction>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                id,
                user_id,
                transaction_type,
                points,
                points_usd_value,
                order_id,
                description,
                metadata,
                created_at
            FROM loyalty_transactions 
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#
        )
        .bind(user_id)
        .bind(limit)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| PointsTransaction {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            user_id: r.get::<uuid::Uuid, _>("user_id").to_string(),
            transaction_type: r.get("transaction_type"),
            points: r.get::<f64, _>("points").to_string(),
            points_usd_value: r.get::<Option<f64>, _>("points_usd_value").map(|v| v.to_string()),
            order_id: r.get::<Option<uuid::Uuid>, _>("order_id").map(|u| u.to_string()),
            description: r.get("description"),
            metadata: r.get("metadata"),
            created_at: r.get("created_at"),
        }).collect())
    }

    /// Get recent cashback transactions
    pub async fn get_recent_cashback(
        &self,
        user_id: &str,
        limit: i64,
    ) -> anyhow::Result<Vec<CashbackTransaction>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                id,
                user_id,
                order_id,
                order_amount_usd,
                cashback_rate,
                cashback_amount_usd,
                cashback_points,
                status,
                created_at,
                paid_at
            FROM cashback_transactions 
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#
        )
        .bind(user_id)
        .bind(limit)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| CashbackTransaction {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            user_id: r.get::<uuid::Uuid, _>("user_id").to_string(),
            order_id: r.get::<uuid::Uuid, _>("order_id").to_string(),
            order_amount_usd: r.get::<f64, _>("order_amount_usd").to_string(),
            cashback_rate: r.get("cashback_rate"),
            cashback_amount_usd: r.get::<f64, _>("cashback_amount_usd").to_string(),
            cashback_points: r.get::<f64, _>("cashback_points").to_string(),
            status: r.get("status"),
            created_at: r.get("created_at"),
            paid_at: r.get("paid_at"),
        }).collect())
    }

    /// Get active reward redemptions
    pub async fn get_active_rewards(&self, user_id: &str) -> anyhow::Result<Vec<LoyaltyRedemption>> {
        let rows = sqlx::query(
            r#"
            SELECT 
                lr.id,
                lr.user_id,
                lr.reward_id,
                loy.name as reward_name,
                lr.points_spent,
                lr.status,
                lr.used_at,
                lr.expires_at,
                lr.created_at
            FROM loyalty_redemptions lr
            JOIN loyalty_rewards loy ON lr.reward_id = loy.id
            WHERE lr.user_id = $1 AND lr.status = 'ACTIVE'
            ORDER BY lr.created_at DESC
            "#
        )
        .bind(user_id)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| LoyaltyRedemption {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            user_id: r.get::<uuid::Uuid, _>("user_id").to_string(),
            reward_id: r.get::<uuid::Uuid, _>("reward_id").to_string(),
            reward_name: r.get("reward_name"),
            points_spent: r.get::<f64, _>("points_spent").to_string(),
            status: r.get("status"),
            used_at: r.get("used_at"),
            expires_at: r.get("expires_at"),
            created_at: r.get("created_at"),
        }).collect())
    }

    /// Get available rewards for user
    pub async fn get_available_rewards(
        &self,
        account: &LoyaltyAccount,
    ) -> anyhow::Result<Vec<LoyaltyReward>> {
        let available_points: f64 = account.available_points.parse()?;
        let current_tier = account.current_tier.clone();

        let rows = sqlx::query(
            r#"
            SELECT 
                id,
                name,
                description,
                reward_type,
                points_cost,
                tier_required,
                discount_percent,
                boost_multiplier,
                is_active,
                stock_remaining,
                total_redeemed
            FROM loyalty_rewards 
            WHERE is_active = true
            AND (stock_remaining IS NULL OR stock_remaining > 0)
            ORDER BY points_cost ASC
            "#
        )
        .fetch_all(&self.db)
        .await?;

        let rewards: Vec<LoyaltyReward> = rows
            .into_iter()
            .filter_map(|r| {
                let points_cost: f64 = r.get("points_cost");
                let tier_req: Option<LoyaltyTier> = r.get("tier_required");
                
                // Filter by points and tier
                if available_points < points_cost {
                    return None;
                }
                
                if let Some(ref req_tier) = tier_req {
                    let req_min = req_tier.min_points();
                    let current_min = current_tier.min_points();
                    if current_min < req_min {
                        return None;
                    }
                }

                Some(LoyaltyReward {
                    id: r.get::<uuid::Uuid, _>("id").to_string(),
                    name: r.get("name"),
                    description: r.get("description"),
                    reward_type: r.get("reward_type"),
                    points_cost: points_cost.to_string(),
                    tier_required: tier_req,
                    discount_percent: r.get("discount_percent"),
                    boost_multiplier: r.get("boost_multiplier"),
                    is_active: r.get("is_active"),
                    stock_remaining: r.get("stock_remaining"),
                    total_redeemed: r.get("total_redeemed"),
                })
            })
            .collect();

        Ok(rewards)
    }

    /// Redeem a reward
    pub async fn redeem_reward(&self, request: RedeemRewardRequest) -> anyhow::Result<String> {
        let user_id = request.user_id;
        let reward_id = request.reward_id;

        // Get user's available points
        let available_points: f64 = sqlx::query_scalar(
            "SELECT available_points FROM loyalty_accounts WHERE user_id = $1"
        )
        .bind(&user_id)
        .fetch_one(&self.db)
        .await?;

        // Get reward details
        let reward = sqlx::query(
            "SELECT points_cost, tier_required FROM loyalty_rewards WHERE id = $1"
        )
        .bind(&reward_id)
        .fetch_one(&self.db)
        .await?;

        let points_cost: f64 = reward.get("points_cost");

        // Check sufficient points
        if available_points < points_cost {
            anyhow::bail!(
                "Insufficient points. Available: {}, Required: {}",
                available_points, points_cost
            );
        }

        // Create redemption
        let redemption_id: uuid::Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO loyalty_redemptions 
            (user_id, reward_id, points_spent, expires_at)
            VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')
            RETURNING id
            "#
        )
        .bind(&user_id)
        .bind(&reward_id)
        .bind(points_cost)
        .fetch_one(&self.db)
        .await?;

        // Deduct points
        sqlx::query(
            r#"
            UPDATE loyalty_accounts 
            SET available_points = available_points - $1,
                redeemed_points = redeemed_points + $1
            WHERE user_id = $2
            "#
        )
        .bind(points_cost)
        .bind(&user_id)
        .execute(&self.db)
        .await?;

        // Create points transaction
        sqlx::query(
            r#"
            INSERT INTO loyalty_transactions 
            (user_id, transaction_type, points, description)
            VALUES ($1, 'REDEEM', $2, $3)
            "#
        )
        .bind(&user_id)
        .bind(-points_cost)
        .bind(format!("Redeemed reward {}", reward_id))
        .execute(&self.db)
        .await?;

        info!("User {} redeemed reward {} for {} points", user_id, reward_id, points_cost);

        Ok(redemption_id.to_string())
    }

    /// Get effective fee discount for user
    pub async fn get_effective_discount(&self, user_id: &str) -> anyhow::Result<f64> {
        let account = self.get_or_create_account(user_id).await?;
        
        // Base tier discount
        let tier_discount = account.current_tier.fee_discount();
        
        // Check for active discount rewards
        let additional_discount: f64 = sqlx::query_scalar(
            r#"
            SELECT COALESCE(SUM(lr.discount_percent), 0)
            FROM loyalty_redemptions lred
            JOIN loyalty_rewards lr ON lred.reward_id = lr.id
            WHERE lred.user_id = $1 
            AND lred.status = 'ACTIVE'
            AND lr.reward_type = 'FEE_DISCOUNT'
            "#
        )
        .bind(user_id)
        .fetch_one(&self.db)
        .await?;

        Ok((tier_discount + additional_discount).min(0.50)) // Max 50% discount
    }

    /// Award bonus points
    pub async fn award_bonus_points(
        &self,
        user_id: &str,
        points: f64,
        description: &str,
    ) -> anyhow::Result<()> {
        sqlx::query(
            "UPDATE loyalty_accounts SET total_points = total_points + $1, available_points = available_points + $1 WHERE user_id = $2"
        )
        .bind(points)
        .bind(user_id)
        .execute(&self.db)
        .await?;

        sqlx::query(
            r#"
            INSERT INTO loyalty_transactions 
            (user_id, transaction_type, points, description)
            VALUES ($1, 'BONUS', $2, $3)
            "#
        )
        .bind(user_id)
        .bind(points)
        .bind(description)
        .execute(&self.db)
        .await?;

        info!("Awarded {} bonus points to user {}: {}", points, user_id, description);

        Ok(())
    }
}
