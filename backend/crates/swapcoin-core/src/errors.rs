use thiserror::Error;

#[derive(Error, Debug)]
pub enum SwapCoinError {
    #[error("Invalid currency pair: {0}/{1}")]
    InvalidCurrencyPair(String, String),

    #[error("Amount below minimum: {0} (min: {1})")]
    AmountBelowMinimum(String, String),

    #[error("Amount above maximum: {0} (max: {1})")]
    AmountAboveMaximum(String, String),

    #[error("Order not found: {0}")]
    OrderNotFound(String),

    #[error("Order expired: {0}")]
    OrderExpired(String),

    #[error("Invalid address: {0}")]
    InvalidAddress(String),

    #[error("Insufficient liquidity")]
    InsufficientLiquidity,

    #[error("Price expired")]
    PriceExpired,

    #[error("Blockchain error: {0}")]
    BlockchainError(String),

    #[error("Database error: {0}")]
    DatabaseError(#[from] sqlx::Error),

    #[error("Redis error: {0}")]
    RedisError(String),

    #[error("Validation error: {0}")]
    ValidationError(String),

    #[error("Internal error: {0}")]
    InternalError(String),
}

impl axum::response::IntoResponse for SwapCoinError {
    fn into_response(self) -> axum::response::Response {
        let (status, error_message) = match &self {
            SwapCoinError::InvalidCurrencyPair(_, _) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            SwapCoinError::AmountBelowMinimum(_, _) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            SwapCoinError::AmountAboveMaximum(_, _) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            SwapCoinError::OrderNotFound(_) => (axum::http::StatusCode::NOT_FOUND, self.to_string()),
            SwapCoinError::OrderExpired(_) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            SwapCoinError::InvalidAddress(_) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            SwapCoinError::InsufficientLiquidity => (axum::http::StatusCode::SERVICE_UNAVAILABLE, self.to_string()),
            SwapCoinError::PriceExpired => (axum::http::StatusCode::GONE, self.to_string()),
            SwapCoinError::ValidationError(_) => (axum::http::StatusCode::BAD_REQUEST, self.to_string()),
            _ => (axum::http::StatusCode::INTERNAL_SERVER_ERROR, "Internal server error".to_string()),
        };

        let body = serde_json::json!({
            "error": error_message,
            "code": status.as_u16(),
        });

        (status, axum::Json(body)).into_response()
    }
}

pub type Result<T> = std::result::Result<T, SwapCoinError>;
