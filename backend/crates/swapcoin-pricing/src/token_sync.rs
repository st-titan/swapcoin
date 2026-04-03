use std::collections::HashMap;
use sqlx::{PgPool, Row};
use tracing::{info, warn, error};

use crate::aggregators::{PriceAggregator, CoinMarketCapAggregator};
use crate::types::TokenInfo;

pub struct TokenSyncService {
    db: PgPool,
}

impl TokenSyncService {
    pub fn new(db: PgPool) -> Self {
        Self { db }
    }

    /// Sync all supported tokens from multiple sources
    pub async fn sync_all_tokens(&self) -> anyhow::Result<SyncResult> {
        info!("Starting token sync...");
        
        let mut all_tokens: Vec<TokenInfo> = Vec::new();
        
        // Try CoinMarketCap first for comprehensive list
        if let Ok(cmc) = CoinMarketCapAggregator::new() {
            match cmc.get_all_cryptocurrencies(1500).await {
                Ok(tokens) => {
                    info!("Fetched {} tokens from CoinMarketCap", tokens.len());
                    all_tokens.extend(tokens);
                }
                Err(e) => {
                    warn!("Failed to fetch from CoinMarketCap: {}", e);
                }
            }
        }

        // Also fetch from DEX aggregators for contract addresses
        // ... (can add 1inch, 0x token lists)

        if all_tokens.is_empty() {
            anyhow::bail!("Could not fetch tokens from any source");
        }

        // Remove duplicates by symbol
        let mut seen = HashMap::new();
        all_tokens.retain(|t| {
            let key = format!("{}-{}", t.symbol.to_uppercase(), t.chain_id);
            seen.insert(key, true).is_none()
        });

        info!("Total unique tokens after dedup: {}", all_tokens.len());

        // Save to database
        let result = self.save_tokens(&all_tokens).await?;

        info!(
            "Token sync complete: {} inserted, {} updated, {} failed",
            result.inserted, result.updated, result.failed
        );

        Ok(result)
    }

    /// Save tokens to database
    async fn save_tokens(&self, tokens: &[TokenInfo]) -> anyhow::Result<SyncResult> {
        let mut inserted = 0;
        let mut updated = 0;
        let mut failed = 0;

        for token in tokens {
            // Determine network from chain_id
            let network = match token.chain_id {
                1 => "ethereum",
                56 => "bsc",
                137 => "polygon",
                42161 => "arbitrum",
                10 => "optimism",
                43114 => "avalanche",
                8453 => "base",
                324 => "zksync",
                250 => "fantom",
                _ => "ethereum",
            };

            let result = sqlx::query(
                r#"
                INSERT INTO currencies (
                    symbol, name, network, contract_address, decimals,
                    icon_url, price_usd, change_24h, is_active
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
                ON CONFLICT (symbol) DO UPDATE SET
                    name = EXCLUDED.name,
                    contract_address = EXCLUDED.contract_address,
                    decimals = EXCLUDED.decimals,
                    icon_url = EXCLUDED.icon_url,
                    price_usd = EXCLUDED.price_usd,
                    change_24h = EXCLUDED.change_24h,
                    updated_at = NOW()
                "#
            )
            .bind(&token.symbol.to_uppercase())
            .bind(&token.name)
            .bind(network)
            .bind(&token.address)
            .bind(token.decimals)
            .bind(&token.logo_url)
            .bind(&token.price_usd)
            .bind(&token.change_24h)
            .execute(&self.db)
            .await;

            match result {
                Ok(r) => {
                    if r.rows_affected() > 0 {
                        if r.rows_affected() == 1 {
                            inserted += 1;
                        } else {
                            updated += 1;
                        }
                    }
                }
                Err(e) => {
                    warn!("Failed to save token {}: {}", token.symbol, e);
                    failed += 1;
                }
            }
        }

        Ok(SyncResult {
            inserted,
            updated,
            failed,
            total: tokens.len(),
        })
    }

    /// Get popular tokens (for default UI display)
    pub async fn get_popular_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        let rows = sqlx::query(
            r#"
            SELECT symbol, name, network, contract_address, decimals,
                   icon_url, price_usd, change_24h
            FROM currencies
            WHERE symbol = ANY($1)
            ORDER BY 
                CASE symbol
                    WHEN 'BTC' THEN 1
                    WHEN 'ETH' THEN 2
                    WHEN 'USDT' THEN 3
                    WHEN 'USDC' THEN 4
                    WHEN 'BNB' THEN 5
                    WHEN 'SOL' THEN 6
                    WHEN 'XRP' THEN 7
                    WHEN 'ADA' THEN 8
                    WHEN 'AVAX' THEN 9
                    WHEN 'DOT' THEN 10
                    ELSE 11
                END
            "#
        )
        .bind(vec![
            "BTC", "ETH", "USDT", "USDC", "BNB", "SOL", "XRP", "ADA", "AVAX", "DOT",
            "MATIC", "LINK", "UNI", "AAVE", "CRV", "SUSHI", "COMP", "MKR", "YFI", "SNX"
        ])
        .fetch_all(&self.db)
        .await?;

        let tokens: Vec<TokenInfo> = rows
            .into_iter()
            .map(|r| TokenInfo {
                symbol: r.get("symbol"),
                name: r.get("name"),
                address: r.get::<String, _>("contract_address"),
                decimals: r.get::<i32, _>("decimals"),
                chain_id: 1, // Default
                logo_url: r.get("icon_url"),
                price_usd: r.get("price_usd"),
                change_24h: r.get("change_24h"),
                volume_24h: "0".to_string(),
            })
            .collect();

        Ok(tokens)
    }

    /// Search tokens by keyword
    pub async fn search_tokens(&self, query: &str) -> anyhow::Result<Vec<TokenInfo>> {
        let pattern = format!("%{}%", query.to_lowercase());
        
        let rows = sqlx::query(
            r#"
            SELECT symbol, name, network, contract_address, decimals,
                   icon_url, price_usd, change_24h
            FROM currencies
            WHERE LOWER(symbol) LIKE $1 OR LOWER(name) LIKE $1
            AND is_active = true
            ORDER BY symbol
            LIMIT 20
            "#
        )
        .bind(&pattern)
        .fetch_all(&self.db)
        .await?;

        let tokens: Vec<TokenInfo> = rows
            .into_iter()
            .map(|r| TokenInfo {
                symbol: r.get("symbol"),
                name: r.get("name"),
                address: r.get::<String, _>("contract_address"),
                decimals: r.get::<i32, _>("decimals"),
                chain_id: 1,
                logo_url: r.get("icon_url"),
                price_usd: r.get("price_usd"),
                change_24h: r.get("change_24h"),
                volume_24h: "0".to_string(),
            })
            .collect();

        Ok(tokens)
    }

    /// Update token prices
    pub async fn update_prices(&self, prices: &[(String, String, String)]) -> anyhow::Result<()> {
        for (symbol, price, change) in prices {
            sqlx::query(
                r#"
                UPDATE currencies
                SET price_usd = $1, change_24h = $2, updated_at = NOW()
                WHERE symbol = $3
                "#
            )
            .bind(price)
            .bind(change)
            .bind(symbol)
            .execute(&self.db)
            .await?;
        }

        info!("Updated prices for {} tokens", prices.len());
        Ok(())
    }
}

pub struct SyncResult {
    pub inserted: usize,
    pub updated: usize,
    pub failed: usize,
    pub total: usize,
}
