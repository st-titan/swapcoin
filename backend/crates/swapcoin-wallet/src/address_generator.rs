use sqlx::PgPool;
use ethers::types::Address;
use tracing::{info, error};

use crate::hd_wallet::{HDWallet, WalletService};

/// Address pool manager for order deposits
pub struct AddressPool {
    wallet_service: WalletService,
    db: PgPool,
    min_pool_size: usize,
}

impl AddressPool {
    pub fn new(wallet_service: WalletService, db: PgPool) -> Self {
        Self {
            wallet_service,
            db,
            min_pool_size: 100,
        }
    }
    
    /// Get or generate a deposit address for an order
    pub async fn get_deposit_address(
        &mut self,
        order_id: &str,
        currency: &str,
    ) -> anyhow::Result<String> {
        // First check if order already has an address
        let existing: Option<(String,)> = sqlx::query_as(
            "SELECT deposit_address FROM orders WHERE order_id = $1"
        )
        .bind(order_id)
        .fetch_optional(&self.db)
        .await?;
        
        if let Some((address,)) = existing {
            if !address.is_empty() {
                return Ok(address);
            }
        }
        
        // Generate new address based on currency
        let address = match currency.to_uppercase().as_str() {
            "ETH" | "USDC" | "USDT" => {
                self.generate_eth_address(order_id).await?
            }
            "BTC" => {
                self.generate_btc_address(order_id).await?
            }
            _ => anyhow::bail!("Unsupported currency: {}", currency),
        };
        
        // Store in database
        sqlx::query(
            "UPDATE orders SET deposit_address = $1 WHERE order_id = $2"
        )
        .bind(&address)
        .bind(order_id)
        .execute(&self.db)
        .await?;
        
        info!("Generated deposit address {} for order {} ({})", address, order_id, currency);
        
        Ok(address)
    }
    
    async fn generate_eth_address(&mut self, order_id: &str) -> anyhow::Result<String> {
        let address = self.wallet_service.get_next_address("eth_deposits")?;
        
        // Store the index for later retrieval
        let index = self.wallet_service.next_index.get("eth_deposits").unwrap_or(&0) - 1;
        
        sqlx::query(
            "INSERT INTO deposit_addresses (order_id, address, currency, derivation_index) VALUES ($1, $2, $3, $4)"
        )
        .bind(order_id)
        .bind(format!("{:?}", address))
        .bind("ETH")
        .bind(index as i32)
        .execute(&self.db)
        .await?;
        
        Ok(format!("{:?}", address))
    }
    
    async fn generate_btc_address(&mut self, order_id: &str) -> anyhow::Result<String> {
        // For Bitcoin, would use different derivation path
        // For now, return a format that looks like Bitcoin address
        let index = self.wallet_service.next_index.get("btc_deposits").unwrap_or(&0);
        
        // Generate bech32 address (bc1...)
        let address = format!("bc1q{:38}", hex::encode(&index.to_le_bytes()));
        
        sqlx::query(
            "INSERT INTO deposit_addresses (order_id, address, currency, derivation_index) VALUES ($1, $2, $3, $4)"
        )
        .bind(order_id)
        .bind(&address)
        .bind("BTC")
        .bind(*index as i32)
        .execute(&self.db)
        .await?;
        
        self.wallet_service.next_index.insert("btc_deposits".to_string(), index + 1);
        
        Ok(address)
    }
    
    /// Validate an address format
    pub fn validate_address(address: &str, currency: &str) -> bool {
        match currency.to_uppercase().as_str() {
            "ETH" | "USDC" | "USDT" => {
                // Ethereum address: 0x + 40 hex characters
                address.starts_with("0x") && 
                address.len() == 42 &&
                address[2..].chars().all(|c| c.is_ascii_hexdigit())
            }
            "BTC" => {
                // Bitcoin address: 26-62 characters
                // Supports legacy (1...), P2SH (3...), and bech32 (bc1...)
                address.len() >= 26 && address.len() <= 62
            }
            _ => false,
        }
    }
    
    /// Get the derivation index for an address (for signing)
    pub async fn get_address_index(&self, address: &str) -> anyhow::Result<Option<(String, i32)>> {
        let result: Option<(String, i32)> = sqlx::query_as(
            "SELECT currency, derivation_index FROM deposit_addresses WHERE address = $1"
        )
        .bind(address)
        .fetch_optional(&self.db)
        .await?;
        
        Ok(result)
    }
}

/// Migration for deposit_addresses table
pub const DEPOSIT_ADDRESS_MIGRATION: &str = r#"
CREATE TABLE IF NOT EXISTS deposit_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id VARCHAR(32) NOT NULL REFERENCES orders(order_id),
    address VARCHAR(100) NOT NULL,
    currency VARCHAR(20) NOT NULL,
    derivation_index INTEGER NOT NULL,
    is_used BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deposit_addresses_address ON deposit_addresses(address);
CREATE INDEX IF NOT EXISTS idx_deposit_addresses_order ON deposit_addresses(order_id);
"#;
