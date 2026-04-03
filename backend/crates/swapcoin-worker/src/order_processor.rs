use sqlx::PgPool;
use tracing::{info, error, warn};
use std::time::Duration;
use swapcoin_core::{Order, OrderStatus, SwapCoinError};
use swapcoin_pricing::PricingService;

pub struct OrderProcessor {
    db: PgPool,
    pricing: PricingService,
}

impl OrderProcessor {
    pub fn new(db: PgPool, pricing: PricingService) -> Self {
        Self { db, pricing }
    }
    
    /// Start the order processing loop
    pub async fn start(&self) -> anyhow::Result<()> {
        info!("Starting order processor");
        
        loop {
            tokio::time::sleep(Duration::from_secs(10)).await;
            
            if let Err(e) = self.process_pending_orders().await {
                error!("Error processing orders: {}", e);
            }
        }
    }
    
    /// Process orders that need action
    async fn process_pending_orders(&self) -> anyhow::Result<()> {
        // 1. Find orders ready for swap (deposit confirmed)
        let ready_orders: Vec<Order> = sqlx::query_as(
            r#"
            SELECT * FROM orders 
            WHERE status = 'DEPOSIT_CONFIRMED'::order_status
            ORDER BY created_at ASC
            LIMIT 10
            "#
        )
        .fetch_all(&self.db)
        .await?;
        
        for order in ready_orders {
            if let Err(e) = self.execute_swap(&order).await {
                error!("Failed to execute swap for {}: {}", order.order_id, e);
            }
        }
        
        // 2. Find expired orders
        let expired_orders: Vec<Order> = sqlx::query_as(
            r#"
            SELECT * FROM orders 
            WHERE status IN ('PENDING_PAYMENT', 'CREATED')
            AND expires_at < NOW()
            ORDER BY created_at ASC
            LIMIT 10
            "#
        )
        .fetch_all(&self.db)
        .await?;
        
        for order in expired_orders {
            if let Err(e) = self.handle_expired_order(&order).await {
                error!("Failed to handle expired order {}: {}", order.order_id, e);
            }
        }
        
        // 3. Find stuck orders (in SWAPping for too long)
        let stuck_orders: Vec<Order> = sqlx::query_as(
            r#"
            SELECT * FROM orders 
            WHERE status = 'SWAPPING'::order_status
            AND updated_at < NOW() - INTERVAL '30 minutes'
            ORDER BY updated_at ASC
            LIMIT 5
            "#
        )
        .fetch_all(&self.db)
        .await?;
        
        for order in stuck_orders {
            warn!("Order {} stuck in SWAPPING state", order.order_id);
            // Could auto-retry or alert admin
        }
        
        Ok(())
    }
    
    /// Execute the swap for an order
    async fn execute_swap(&self, order: &Order) -> Result<(), SwapCoinError> {
        info!("Executing swap for order {}", order.order_id);
        
        // Update status to SWAPPING
        sqlx::query("UPDATE orders SET status = 'SWAPPING'::order_status WHERE order_id = $1")
            .bind(&order.order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        // Get fresh quote for the swap
        let quote_request = swapcoin_pricing::QuoteRequest {
            from_currency: order.from_currency.clone(),
            to_currency: order.to_currency.clone(),
            from_chain: Some(order.from_network.clone()),
            to_chain: Some(order.to_network.clone()),
            amount: order.from_amount.clone(),
            rate_type: swapcoin_pricing::RateType::Floating,
            recipient_address: Some(order.recipient_address.clone()),
        };
        
        let quote = match self.pricing.get_best_quote(&quote_request).await {
            Ok(q) => q,
            Err(e) => {
                error!("Failed to get quote for swap: {}", e);
                return Err(SwapCoinError::ValidationError("Price fetch failed".to_string()));
            }
        };
        
        // Calculate minimum acceptable amount (with slippage protection)
        let expected_amount: f64 = order.to_amount.as_ref()
            .and_then(|a| a.parse().ok())
            .unwrap_or(0.0);
        
        let actual_amount: f64 = quote.to_amount.parse().unwrap_or(0.0);
        let slippage = if expected_amount > 0.0 {
            (expected_amount - actual_amount) / expected_amount
        } else {
            0.0
        };
        
        // Check slippage (max 1%)
        if slippage > 0.01 {
            warn!(
                "High slippage detected for {}: {:.2}%, expected: {}, got: {}",
                order.order_id, slippage * 100.0, expected_amount, actual_amount
            );
        }
        
        // Update order with actual amounts
        sqlx::query(
            r#"
            UPDATE orders 
            SET to_amount = $1,
                exchange_rate = $2,
                service_fee = $3,
                network_fee = $4,
                updated_at = NOW()
            WHERE order_id = $5
            "#
        )
        .bind(&quote.to_amount)
        .bind(&quote.exchange_rate)
        .bind(&quote.service_fee)
        .bind(&quote.network_fee)
        .bind(&order.order_id)
        .execute(&self.db)
        .await
        .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        // Execute the actual swap through DEX
        // This would call 1inch/0x router
        match self.execute_dex_swap(order, &quote).await {
            Ok(tx_hash) => {
                info!("Swap executed for {}: tx {}", order.order_id, tx_hash);
                
                // Update to SENDING status
                sqlx::query(
                    r#"
                    UPDATE orders 
                    SET status = 'SENDING'::order_status,
                        swap_tx_hash = $1
                    WHERE order_id = $2
                    "#
                )
                .bind(&tx_hash)
                .bind(&order.order_id)
                .execute(&self.db)
                .await
                .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
                
                // Queue payout
                self.queue_payout(order).await?;
            }
            Err(e) => {
                error!("DEX swap failed for {}: {}", order.order_id, e);
                self.handle_swap_failure(order).await?;
            }
        }
        
        Ok(())
    }
    
    /// Execute swap through DEX aggregator
    async fn execute_dex_swap(&self, order: &Order, quote: &swapcoin_pricing::PriceQuote) -> Result<String, SwapCoinError> {
        info!(
            "Calling DEX aggregator for {}: {} {} -> {} {}",
            order.order_id, order.from_amount, order.from_currency,
            quote.to_amount, order.to_currency
        );
        
        // In production:
        // 1. Build swap transaction through 1inch/0x API
        // 2. Sign with hot wallet
        // 3. Submit to mempool
        // 4. Return tx hash
        
        // For now, simulate
        let tx_hash = format!("0x{}", hex::encode(&uuid::Uuid::new_v4().as_bytes()));
        
        tokio::time::sleep(Duration::from_secs(2)).await;
        
        Ok(tx_hash)
    }
    
    /// Queue payout to user
    async fn queue_payout(&self, order: &Order) -> Result<(), SwapCoinError> {
        info!("Queueing payout for {} to {}", order.order_id, order.recipient_address);
        
        // Add to payout queue (Redis or database)
        // Worker will pick this up and send transaction
        
        Ok(())
    }
    
    /// Handle swap failure
    async fn handle_swap_failure(&self, order: &Order) -> Result<(), SwapCoinError> {
        warn!("Handling swap failure for {}", order.order_id);
        
        // Could retry or go to refund
        sqlx::query("UPDATE orders SET status = 'FAILED'::order_status WHERE order_id = $1")
            .bind(&order.order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        // Trigger refund
        self.initiate_refund(order).await?;
        
        Ok(())
    }
    
    /// Initiate refund for failed order
    async fn initiate_refund(&self, order: &Order) -> Result<(), SwapCoinError> {
        info!("Initiating refund for {}", order.order_id);
        
        // In production: Send funds back to deposit address
        
        sqlx::query("UPDATE orders SET status = 'REFUNDED'::order_status WHERE order_id = $1")
            .bind(&order.order_id)
            .execute(&self.db)
            .await
            .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        
        Ok(())
    }
    
    /// Handle expired order
    async fn handle_expired_order(&self, order: &Order) -> Result<(), SwapCoinError> {
        info!("Handling expired order {}", order.order_id);
        
        // Check if deposit was received
        if order.deposit_tx_hash.is_some() {
            // Partial payment or late deposit - needs manual review
            warn!("Expired order {} has deposit - needs review", order.order_id);
        } else {
            // No deposit, just expire
            sqlx::query("UPDATE orders SET status = 'EXPIRED'::order_status WHERE order_id = $1")
                .bind(&order.order_id)
                .execute(&self.db)
                .await
                .map_err(|e| SwapCoinError::DatabaseError(e.to_string()))?;
        }
        
        Ok(())
    }
}
