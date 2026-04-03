use sqlx::PgPool;
use redis::Client as RedisClient;
use std::sync::Arc;
use swapcoin_pricing::PricingService;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub redis: RedisClient,
    pub pricing: Arc<PricingService>,
}

impl AppState {
    pub async fn get_redis_conn(&self) -> Result<redis::aio::Connection, redis::RedisError> {
        self.redis.get_async_connection().await
    }
}
