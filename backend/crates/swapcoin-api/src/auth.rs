use axum::{
    http::{StatusCode, HeaderMap, header::AUTHORIZATION},
};
use std::sync::Arc;
use uuid::Uuid;

use swapcoin_core::SwapCoinError;
use crate::state::AppState;

pub async fn require_admin(
    headers: &HeaderMap,
    state: &Arc<AppState>,
) -> Result<Uuid, SwapCoinError> {
    // Get authorization header
    let auth_header = headers
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .ok_or_else(|| SwapCoinError::ValidationError("Missing authorization header".to_string()))?;

    // Parse "Bearer <token>"
    let token = auth_header
        .strip_prefix("Bearer ")
        .ok_or_else(|| SwapCoinError::ValidationError("Invalid authorization format".to_string()))?;

    // TODO: Implement proper JWT validation
    // For now, check if user exists and is admin
    let user_id = Uuid::parse_str(token)
        .map_err(|_| SwapCoinError::ValidationError("Invalid token".to_string()))?;

    let is_admin: Option<bool> = sqlx::query_scalar(
        "SELECT is_admin FROM users WHERE id = $1"
    )
    .bind(user_id)
    .fetch_optional(&state.db)
    .await?;

    match is_admin {
        Some(true) => Ok(user_id),
        _ => Err(SwapCoinError::ValidationError("Admin access required".to_string())),
    }
}

pub async fn require_auth(
    headers: &HeaderMap,
    state: &Arc<AppState>,
) -> Result<Uuid, SwapCoinError> {
    let auth_header = headers
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .ok_or_else(|| SwapCoinError::ValidationError("Missing authorization header".to_string()))?;

    let token = auth_header
        .strip_prefix("Bearer ")
        .ok_or_else(|| SwapCoinError::ValidationError("Invalid authorization format".to_string()))?;

    let user_id = Uuid::parse_str(token)
        .map_err(|_| SwapCoinError::ValidationError("Invalid token".to_string()))?;

    // Check if user exists
    let exists: Option<bool> = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM users WHERE id = $1)"
    )
    .bind(user_id)
    .fetch_one(&state.db)
    .await?;

    if exists.unwrap_or(false) {
        Ok(user_id)
    } else {
        Err(SwapCoinError::ValidationError("Invalid user".to_string()))
    }
}

// Generate a simple API key for admin (in production, use proper JWT)
pub fn generate_admin_token(user_id: Uuid) -> String {
    user_id.to_string()
}
