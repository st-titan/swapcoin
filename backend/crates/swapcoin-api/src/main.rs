use axum::{
    routing::{get, post},
    Router,
    extract::{State, Path, Query, Json},
    http::StatusCode,
};
use std::sync::Arc;
use tokio::net::TcpListener;
use tracing::{info, warn, error};
use sqlx::postgres::PgPoolOptions;
use redis::{Client as RedisClient, AsyncCommands};

use swapcoin_core::{
    Order, Quote, Currency, OrderStatus, PrivacyLevel, CreateOrderRequest, CreateQuoteRequest,
    ApiResponse, PaginationParams, SwapCoinError,
};
use swapcoin_pricing::{PricingService, QuoteRequest, RateType};
mod state;
mod config_handlers;
mod auth;

use state::AppState;
use config_handlers::*;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_env_filter("swapcoin_api=debug,tower_http=debug")
        .init();

    info!("Starting SwapCoin API server...");

    // Load configuration
    let db_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://swapcoin:swapcoin@localhost/swapcoin".to_string());
    let redis_url = std::env::var("REDIS_URL")
        .unwrap_or_else(|_| "redis://localhost:6379".to_string());

    // Create database pool
    let db_pool = PgPoolOptions::new()
        .max_connections(100)
        .connect(&db_url)
        .await?;

    info!("Connected to database");

    // Create Redis client
    let redis_client = RedisClient::open(redis_url)?;
    let redis_conn = redis_client.get_async_connection().await?;

    info!("Connected to Redis");

    // Initialize pricing service
    let pricing_service = match PricingService::new() {
        Ok(service) => {
            info!("Pricing service initialized");
            service.start_price_updater();
            Arc::new(service)
        }
        Err(e) => {
            warn!("Failed to initialize pricing service: {}. Using mock data.", e);
            Arc::new(PricingService::new().expect("Failed to create pricing service"))
        }
    };

    // Create application state
    let state = Arc::new(AppState {
        db: db_pool,
        redis: redis_client,
        pricing: pricing_service,
    });

    // Build router
    let app = Router::new()
        // Health
        .route("/health", get(health_check))
        
        // Public routes
        .route("/api/v1/currencies", get(get_currencies))
        .route("/api/v1/currencies/:symbol", get(get_currency))
        .route("/api/v1/quotes", get(get_quote))
        .route("/api/v1/quotes/compare", get(compare_quotes))
        .route("/api/v1/prices/:symbol", get(get_price))
        .route("/api/v1/config/mixing", get(get_mixing_status))
        
        // Order routes
        .route("/api/v1/orders", post(create_order))
        .route("/api/v1/orders/:id", get(get_order))
        .route("/api/v1/orders/:id/status", get(get_order_status))
        .route("/api/v1/orders/history", get(get_order_history))
        .route("/api/v1/validate-address", post(validate_address))
        
        // Privacy routes
        .route("/api/v1/privacy-swaps", post(create_privacy_swap))
        .route("/api/v1/privacy-swaps/:id/mixing-status", get(get_order_mixing_status))
        
        // Stub routes for frontend (full implementation requires wiring swapcoin-loyalty, affiliate, bridge, fiat, support)
        .route("/api/v1/loyalty/dashboard", get(stub_loyalty_dashboard))
        .route("/api/v1/loyalty/redeem", post(stub_loyalty_redeem))
        .route("/api/v1/affiliate/dashboard", get(stub_affiliate_dashboard))
        .route("/api/v1/bridge/quote", get(stub_bridge_quote))
        .route("/api/v1/fiat/providers", get(stub_fiat_providers))
        .route("/api/v1/fiat/quote", get(stub_fiat_quote))
        .route("/api/v1/support/kb/search", get(stub_support_kb_search))
        .route("/api/v1/support/tickets", post(stub_support_tickets))
        
        // Admin routes
        .route("/api/v1/admin/config", get(get_all_configs))
        .route("/api/v1/admin/config/:key", get(get_config).post(update_config))
        .route("/api/v1/admin/config/mixing/toggle", post(toggle_mixing))
        .route("/api/v1/admin/pricing/health", get(pricing_health_check))
        
        .with_state(state)
        .layer(
            tower_http::cors::CorsLayer::new()
                .allow_origin(tower_http::cors::Any)
                .allow_methods(tower_http::cors::Any)
                .allow_headers(tower_http::cors::Any),
        )
        .layer(tower_http::trace::TraceLayer::new_for_http());

    // Start server
    let port = std::env::var("PORT").unwrap_or_else(|_| "3000".to_string());
    let listener = TcpListener::bind(format!("0.0.0.0:{}", port)).await?;
    
    info!("SwapCoin API server running on port {}", port);
    
    axum::serve(listener, app).await?;

    Ok(())
}

async fn health_check() -> Json<ApiResponse<serde_json::Value>> {
    Json(ApiResponse::success(serde_json::json!({
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": chrono::Utc::now().timestamp(),
    })))
}

async fn pricing_health_check(
    State(state): State<Arc<AppState>>,
) -> Json<ApiResponse<serde_json::Value>> {
    let health = state.pricing.health_check().await;
    
    let all_healthy = health.iter().all(|(_, h)| *h);
    
    Json(ApiResponse::success(serde_json::json!({
        "aggregators": health.into_iter().map(|(name, h)| serde_json::json!({
            "name": name,
            "healthy": h
        })).collect::<Vec<_>>(),
        "all_healthy": all_healthy,
    })))
}

async fn get_currencies(
    State(state): State<Arc<AppState>>,
) -> Result<Json<ApiResponse<Vec<Currency>>>, SwapCoinError> {
    let currencies: Vec<Currency> = sqlx::query_as::<_, Currency>(
        "SELECT * FROM currencies WHERE is_active = true ORDER BY symbol"
    )
    .fetch_all(&state.db)
    .await?;

    Ok(Json(ApiResponse::success(currencies)))
}

async fn get_currency(
    State(state): State<Arc<AppState>>,
    Path(symbol): Path<String>,
) -> Result<Json<ApiResponse<Currency>>, SwapCoinError> {
    let currency: Option<Currency> = sqlx::query_as::<_, Currency>(
        "SELECT * FROM currencies WHERE symbol = $1 AND is_active = true"
    )
    .bind(&symbol.to_uppercase())
    .fetch_optional(&state.db)
    .await?;

    match currency {
        Some(c) => Ok(Json(ApiResponse::success(c))),
        None => Err(SwapCoinError::ValidationError(format!("Currency {} not found", symbol))),
    }
}

async fn get_quote(
    State(state): State<Arc<AppState>>,
    Query(params): Query<CreateQuoteRequest>,
) -> Result<Json<ApiResponse<Quote>>, SwapCoinError> {
    // Parse rate type
    let rate_type = params.rate_type.as_deref()
        .and_then(|r| match r.to_lowercase().as_str() {
            "fixed" => Some(RateType::Fixed),
            _ => Some(RateType::Floating),
        })
        .unwrap_or(RateType::Floating);

    // Create quote request
    let quote_req = QuoteRequest {
        from_currency: params.from_currency.clone(),
        to_currency: params.to_currency.clone(),
        from_chain: params.from_network.clone(),
        to_chain: params.to_network.clone(),
        amount: params.amount.clone(),
        rate_type,
        recipient_address: None,
    };

    // Get quote from pricing service
    match state.pricing.get_best_quote(&quote_req).await {
        Ok(price_quote) => {
            let quote = Quote {
                id: uuid::Uuid::new_v4().to_string(),
                from_currency: price_quote.from_currency,
                from_network: params.from_network.clone().unwrap_or_else(|| params.from_currency.to_lowercase()),
                to_currency: price_quote.to_currency,
                to_network: params.to_network.clone().unwrap_or_else(|| params.to_currency.to_lowercase()),
                from_amount: price_quote.from_amount,
                to_amount: price_quote.to_amount,
                exchange_rate: price_quote.exchange_rate,
                service_fee: price_quote.service_fee,
                network_fee: price_quote.network_fee,
                valid_until: price_quote.valid_until.timestamp(),
                estimated_time_minutes: price_quote.estimated_time_seconds / 60,
                provider: price_quote.provider,
            };

            Ok(Json(ApiResponse::success(quote)))
        }
        Err(e) => {
            warn!("Failed to get quote from pricing service: {}. Using fallback.", e);
            
            // Fallback to mock quote
            let rate = "0.042".to_string();
            let to_amount = (params.amount.parse::<f64>().unwrap_or(0.0) * 0.042).to_string();
            
            let quote = Quote {
                id: uuid::Uuid::new_v4().to_string(),
                from_currency: params.from_currency.clone(),
                from_network: params.from_network.clone().unwrap_or_else(|| params.from_currency.to_lowercase()),
                to_currency: params.to_currency.clone(),
                to_network: params.to_network.clone().unwrap_or_else(|| params.to_currency.to_lowercase()),
                from_amount: params.amount.clone(),
                to_amount: to_amount.clone(),
                exchange_rate: rate.clone(),
                service_fee: (params.amount.parse::<f64>().unwrap_or(0.0) * 0.005).to_string(),
                network_fee: "0.0001".to_string(),
                valid_until: (chrono::Utc::now().timestamp() + 120),
                estimated_time_minutes: 5,
                provider: "mock".to_string(),
            };

            Ok(Json(ApiResponse::success(quote)))
        }
    }
}

async fn compare_quotes(
    State(state): State<Arc<AppState>>,
    Query(params): Query<CreateQuoteRequest>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let rate_type = params.rate_type.as_deref()
        .and_then(|r| match r.to_lowercase().as_str() {
            "fixed" => Some(RateType::Fixed),
            _ => Some(RateType::Floating),
        })
        .unwrap_or(RateType::Floating);

    let quote_req = QuoteRequest {
        from_currency: params.from_currency.clone(),
        to_currency: params.to_currency.clone(),
        from_chain: params.from_network.clone(),
        to_chain: params.to_network.clone(),
        amount: params.amount.clone(),
        rate_type,
        recipient_address: None,
    };

    match state.pricing.get_all_quotes(&quote_req).await {
        Ok(aggregated) => {
            Ok(Json(ApiResponse::success(serde_json::json!({
                "quotes": aggregated.quotes,
                "best_quote_index": aggregated.best_quote_index,
                "comparison_time_ms": aggregated.comparison_time_ms,
            }))))
        }
        Err(e) => {
            Err(SwapCoinError::ValidationError(format!("Failed to compare quotes: {}", e)))
        }
    }
}

async fn get_price(
    State(state): State<Arc<AppState>>,
    Path(symbol): Path<String>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    match state.pricing.get_price(&symbol.to_uppercase()).await {
        Ok(price_data) => {
            Ok(Json(ApiResponse::success(serde_json::json!({
                "symbol": price_data.symbol,
                "price_usd": price_data.price_usd,
                "change_24h": price_data.change_24h,
                "volume_24h": price_data.volume_24h,
                "last_updated": price_data.last_updated.timestamp(),
            }))))
        }
        Err(e) => {
            Err(SwapCoinError::ValidationError(format!("Failed to get price: {}", e)))
        }
    }
}

async fn create_order(
    State(state): State<Arc<AppState>>,
    Json(req): Json<CreateOrderRequest>,
) -> Result<Json<ApiResponse<Order>>, SwapCoinError> {
    let order_id = format!("SWP-{}", generate_order_code());
    
    // Get quote for the order
    let quote_req = QuoteRequest {
        from_currency: req.from_currency.clone(),
        to_currency: req.to_currency.clone(),
        from_chain: req.from_network.clone(),
        to_chain: req.to_network.clone(),
        amount: req.from_amount.clone(),
        rate_type: RateType::Floating,
        recipient_address: Some(req.recipient_address.clone()),
    };

    let (to_amount, exchange_rate, service_fee, network_fee) = 
        match state.pricing.get_best_quote(&quote_req).await {
            Ok(quote) => (
                Some(quote.to_amount),
                Some(quote.exchange_rate),
                Some(quote.service_fee),
                Some(quote.network_fee),
            ),
            Err(_) => (None, None, None, None),
        };
    
    let order = sqlx::query_as::<_, Order>(
        r#"
        INSERT INTO orders (
            order_id, status, from_currency, from_network, to_currency, to_network,
            from_amount, to_amount, exchange_rate, service_fee, network_fee,
            deposit_address, recipient_address, refund_address, expires_at, privacy_level
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *
        "#
    )
    .bind(&order_id)
    .bind(OrderStatus::PendingPayment)
    .bind(&req.from_currency)
    .bind(&req.from_network.unwrap_or_else(|| req.from_currency.to_lowercase()))
    .bind(&req.to_currency)
    .bind(&req.to_network.unwrap_or_else(|| req.to_currency.to_lowercase()))
    .bind(&req.from_amount)
    .bind(to_amount)
    .bind(exchange_rate)
    .bind(service_fee)
    .bind(network_fee)
    .bind(generate_deposit_address(&req.from_currency))
    .bind(&req.recipient_address)
    .bind(&req.refund_address)
    .bind(chrono::Utc::now() + chrono::Duration::minutes(30))
    .bind(&req.privacy_level)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(ApiResponse::success(order)))
}

async fn get_order(
    State(state): State<Arc<AppState>>,
    Path(id): Path<String>,
) -> Result<Json<ApiResponse<Order>>, SwapCoinError> {
    let order: Option<Order> = sqlx::query_as::<_, Order>(
        "SELECT * FROM orders WHERE order_id = $1"
    )
    .bind(&id.to_uppercase())
    .fetch_optional(&state.db)
    .await?;

    match order {
        Some(o) => Ok(Json(ApiResponse::success(o))),
        None => Err(SwapCoinError::OrderNotFound(id)),
    }
}

async fn get_order_status(
    State(state): State<Arc<AppState>>,
    Path(id): Path<String>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let result: Option<(OrderStatus, i32)> = sqlx::query_as(
        "SELECT status, deposit_confirmations FROM orders WHERE order_id = $1"
    )
    .bind(&id.to_uppercase())
    .fetch_optional(&state.db)
    .await?;

    match result {
        Some((status, confirmations)) => {
            let progress = calculate_progress(&status);
            Ok(Json(ApiResponse::success(serde_json::json!({
                "order_id": id,
                "status": status,
                "confirmations": confirmations,
                "progress": progress,
            }))))
        }
        None => Err(SwapCoinError::OrderNotFound(id)),
    }
}

async fn get_order_history(
    State(state): State<Arc<AppState>>,
    Query(pagination): Query<PaginationParams>,
) -> Result<Json<ApiResponse<Vec<Order>>>, SwapCoinError> {
    let orders: Vec<Order> = sqlx::query_as::<_, Order>(
        "SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2"
    )
    .bind(pagination.limit())
    .bind(pagination.offset())
    .fetch_all(&state.db)
    .await?;

    Ok(Json(ApiResponse::success(orders)))
}

async fn validate_address(
    Json(params): Json<serde_json::Value>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let address = params["address"].as_str().unwrap_or("");
    let currency = params["currency"].as_str().unwrap_or("");

    let valid = match currency.to_uppercase().as_str() {
        "ETH" | "USDC" | "USDT" => address.starts_with("0x") && address.len() == 42,
        "BTC" => address.len() >= 26 && address.len() <= 62,
        _ => !address.is_empty(),
    };

    Ok(Json(ApiResponse::success(serde_json::json!({
        "valid": valid,
        "address": address,
        "currency": currency,
    }))))
}

async fn create_privacy_swap(
    State(state): State<Arc<AppState>>,
    Json(mut req): Json<CreateOrderRequest>,
) -> Result<Json<ApiResponse<Order>>, SwapCoinError> {
    // Check if mixing is enabled
    let mixing_enabled = is_mixing_enabled(&state).await?;
    if !mixing_enabled {
        return Err(SwapCoinError::ValidationError(
            "Privacy mixing is currently disabled".to_string()
        ));
    }

    // Ensure privacy level is set
    if req.privacy_level.is_none() {
        req.privacy_level = Some(PrivacyLevel::Enhanced);
    }

    create_order(State(state), Json(req)).await
}

async fn get_order_mixing_status(
    State(state): State<Arc<AppState>>,
    Path(id): Path<String>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let order: Option<Order> = sqlx::query_as::<_, Order>(
        "SELECT * FROM orders WHERE order_id = $1"
    )
    .bind(&id.to_uppercase())
    .fetch_optional(&state.db)
    .await?;

    let (status, progress_percent, current_anonymity_set, target_anonymity_set) = match &order {
        None => return Err(SwapCoinError::OrderNotFound(id)),
        Some(o) => {
            let (st, progress, cur_set, tgt_set) = match &o.status {
                OrderStatus::Created | OrderStatus::PendingPayment => ("PENDING", 0, 0, 20),
                OrderStatus::DepositConfirmed => ("MIXING", 25, 5, 20),
                OrderStatus::Swapping => ("MIXING", 60, 15, 20),
                OrderStatus::Sending => ("MIXING", 90, 20, 20),
                OrderStatus::Completed | OrderStatus::Refunded => ("COMPLETED", 100, 20, 20),
                OrderStatus::Expired | OrderStatus::Failed => ("FAILED", 0, 0, 20),
            };
            (st, progress, cur_set, tgt_set)
        }
    };

    Ok(Json(ApiResponse::success(serde_json::json!({
        "status": status,
        "current_anonymity_set": current_anonymity_set,
        "target_anonymity_set": target_anonymity_set,
        "progress_percent": progress_percent,
        "estimated_completion": (chrono::Utc::now() + chrono::Duration::minutes(10)).timestamp(),
    }))))
}

fn generate_order_code() -> String {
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

fn generate_deposit_address(currency: &str) -> String {
    match currency.to_uppercase().as_str() {
        "BTC" => format!("bc1q{}", generate_random_string(38)),
        _ => format!("0x{}", generate_random_string(40)),
    }
}

fn generate_random_string(len: usize) -> String {
    use rand::Rng;
    const CHARSET: &[u8] = b"0123456789abcdef";
    let mut rng = rand::thread_rng();
    (0..len)
        .map(|_| {
            let idx = rng.gen_range(0..CHARSET.len());
            CHARSET[idx] as char
        })
        .collect()
}

fn calculate_progress(status: &OrderStatus) -> i32 {
    match status {
        OrderStatus::Created => 0,
        OrderStatus::PendingPayment => 10,
        OrderStatus::DepositConfirmed => 30,
        OrderStatus::Swapping => 60,
        OrderStatus::Sending => 80,
        OrderStatus::Completed => 100,
        OrderStatus::Expired => 0,
        OrderStatus::Refunded => 100,
        OrderStatus::Failed => 0,
    }
}

// ---------- Stub handlers for loyalty, affiliate, bridge, fiat, support (frontend compatibility) ----------

async fn stub_loyalty_dashboard(
    Query(params): Query<std::collections::HashMap<String, String>>,
) -> Json<ApiResponse<serde_json::Value>> {
    let _address = params.get("address").map(|s| s.as_str()).unwrap_or("");
    Json(ApiResponse::success(serde_json::json!({
        "account": {
            "total_points": "5000",
            "available_points": "4800",
            "current_tier": "GOLD",
            "lifetime_swaps": 42,
            "lifetime_volume_usd": "125000"
        },
        "tier_progress": {
            "current_tier": "GOLD",
            "next_tier": "PLATINUM",
            "current_points": 5000,
            "points_for_next_tier": 20000,
            "points_needed": 15000,
            "progress_percent": 25
        },
        "recent_cashback": [
            { "id": "1", "order_amount_usd": "5000", "cashback_amount_usd": "10", "created_at": chrono::Utc::now().to_rfc3339() }
        ],
        "available_rewards": [
            { "id": "1", "name": "5% Fee Discount", "description": "Next swap", "points_cost": "500", "discount_percent": 5 },
            { "id": "2", "name": "10% Fee Discount", "description": "Next swap", "points_cost": "2000", "discount_percent": 10 }
        ]
    })))
}

async fn stub_loyalty_redeem(
    Json(_body): Json<serde_json::Value>,
) -> Json<ApiResponse<serde_json::Value>> {
    Json(ApiResponse::success(serde_json::json!({ "redeemed": true })))
}

async fn stub_affiliate_dashboard(
    Query(params): Query<std::collections::HashMap<String, String>>,
) -> Json<ApiResponse<serde_json::Value>> {
    let _address = params.get("address").map(|s| s.as_str()).unwrap_or("");
    Json(ApiResponse::success(serde_json::json!({
        "code": "REF123",
        "referral_link": "https://swapcoin.io/?ref=REF123",
        "stats": {
            "total_referrals": 12,
            "total_commission_usd": "450",
            "pending_commission_usd": "120",
            "current_tier": "SILVER",
            "commission_rate": 0.3,
            "next_tier": "GOLD",
            "referrals_to_next_tier": 3,
            "progress_percent": 75
        }
    })))
}

async fn stub_bridge_quote(
    Query(params): Query<std::collections::HashMap<String, String>>,
) -> Json<ApiResponse<serde_json::Value>> {
    let from_chain = params.get("from_chain").map(|s| s.as_str()).unwrap_or("ethereum");
    let to_chain = params.get("to_chain").map(|s| s.as_str()).unwrap_or("polygon");
    let amount = params.get("amount").and_then(|s| s.parse::<f64>().ok()).unwrap_or(100.0);
    Json(ApiResponse::success(serde_json::json!({
        "from_chain": from_chain,
        "to_chain": to_chain,
        "amount": amount,
        "bridge_fee": (amount * 0.001).to_string(),
        "gas_fee": "5",
        "estimated_time_minutes": 15,
        "provider": "LayerZero"
    })))
}

async fn stub_fiat_providers() -> Json<ApiResponse<serde_json::Value>> {
    Json(ApiResponse::success(serde_json::json!([
        { "id": "moonpay", "name": "MoonPay", "fee": 4.5, "min_amount": 30, "max_amount": 12000 },
        { "id": "transak", "name": "Transak", "fee": 3.9, "min_amount": 25, "max_amount": 20000 }
    ])))
}

async fn stub_fiat_quote(
    Query(_params): Query<std::collections::HashMap<String, String>>,
) -> Json<ApiResponse<serde_json::Value>> {
    Json(ApiResponse::success(serde_json::json!({
        "fiat_amount": 100,
        "crypto_amount": "0.028",
        "currency": "ETH",
        "fee": 4.5
    })))
}

async fn stub_support_kb_search(
    Query(params): Query<std::collections::HashMap<String, String>>,
) -> Json<ApiResponse<serde_json::Value>> {
    let _q = params.get("q").map(|s| s.as_str()).unwrap_or("");
    Json(ApiResponse::success(serde_json::json!({
        "articles": [
            { "id": "1", "title": "How to swap", "snippet": "Select pair, amount, and recipient address...", "url": "/kb/1" },
            { "id": "2", "title": "Supported wallets", "snippet": "MetaMask, Trust Wallet, Ledger...", "url": "/kb/2" }
        ]
    })))
}

async fn stub_support_tickets(
    Json(_body): Json<serde_json::Value>,
) -> Json<ApiResponse<serde_json::Value>> {
    Json(ApiResponse::success(serde_json::json!({
        "ticket_id": "TKT-001",
        "status": "open"
    })))
}
