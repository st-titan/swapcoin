use axum::{
    extract::{State, Path},
    Json,
    http::StatusCode,
};
use std::sync::Arc;

use swapcoin_core::{
    SystemConfig, UpdateConfigRequest, MixingToggleRequest, ConfigItem,
    ApiResponse, SwapCoinError,
};

use crate::state::AppState;
use crate::auth::require_admin;

// Get all configurations (admin only)
pub async fn get_all_configs(
    State(state): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Result<Json<ApiResponse<Vec<ConfigItem>>>, SwapCoinError> {
    require_admin(&headers, &state).await?;

    let configs: Vec<ConfigItem> = sqlx::query_as::<_, SystemConfig>(
        "SELECT id, key, value, description, updated_at, updated_by FROM system_config ORDER BY key"
    )
    .fetch_all(&state.db)
    .await?
    .into_iter()
    .map(|c| ConfigItem {
        key: c.key,
        value: c.value,
        description: c.description.unwrap_or_default(),
        updated_at: c.updated_at,
    })
    .collect();

    Ok(Json(ApiResponse::success(configs)))
}

// Get specific configuration (public for some, admin for others)
pub async fn get_config(
    State(state): State<Arc<AppState>>,
    Path(key): Path<String>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let config: Option<SystemConfig> = sqlx::query_as::<_, SystemConfig>(
        "SELECT id, key, value, description, updated_at, updated_by FROM system_config WHERE key = $1"
    )
    .bind(&key)
    .fetch_optional(&state.db)
    .await?;

    match config {
        Some(c) => Ok(Json(ApiResponse::success(c.value))),
        None => Err(SwapCoinError::ValidationError(format!("Config {} not found", key))),
    }
}

// Update configuration (admin only)
pub async fn update_config(
    State(state): State<Arc<AppState>>,
    Path(key): Path<String>,
    headers: axum::http::HeaderMap,
    Json(req): Json<UpdateConfigRequest>,
) -> Result<Json<ApiResponse<SystemConfig>>, SwapCoinError> {
    let admin_id = require_admin(&headers, &state).await?;

    // Validate config key
    let allowed_keys = vec!["mixing", "fees", "limits", "maintenance"];
    if !allowed_keys.contains(&key.as_str()) {
        return Err(SwapCoinError::ValidationError("Invalid config key".to_string()));
    }

    let config = sqlx::query_as::<_, SystemConfig>(
        r#"
        UPDATE system_config 
        SET value = $1, updated_by = $2, updated_at = NOW()
        WHERE key = $3
        RETURNING id, key, value, description, updated_at, updated_by
        "#
    )
    .bind(&req.value)
    .bind(admin_id)
    .bind(&key)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(ApiResponse::success(config)))
}

// Toggle mixing feature (admin only)
pub async fn toggle_mixing(
    State(state): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
    Json(req): Json<MixingToggleRequest>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let admin_id = require_admin(&headers, &state).await?;

    // Get current mixing config
    let current: Option<SystemConfig> = sqlx::query_as::<_, SystemConfig>(
        "SELECT id, key, value, description, updated_at, updated_by FROM system_config WHERE key = 'mixing'"
    )
    .fetch_optional(&state.db)
    .await?;

    let mut new_value = match current {
        Some(c) => c.value,
        None => serde_json::json!({"enabled": false, "min_anonymity_set": 5, "max_anonymity_set": 100}),
    };

    // Update enabled field
    if let Some(obj) = new_value.as_object_mut() {
        obj.insert("enabled".to_string(), serde_json::json!(req.enabled));
    }

    let config = sqlx::query_as::<_, SystemConfig>(
        r#"
        UPDATE system_config 
        SET value = $1, updated_by = $2, updated_at = NOW()
        WHERE key = 'mixing'
        RETURNING id, key, value, description, updated_at, updated_by
        "#
    )
    .bind(&new_value)
    .bind(admin_id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(ApiResponse::success(config.value)))
}

// Get mixing status (public)
pub async fn get_mixing_status(
    State(state): State<Arc<AppState>>,
) -> Result<Json<ApiResponse<serde_json::Value>>, SwapCoinError> {
    let config: Option<SystemConfig> = sqlx::query_as::<_, SystemConfig>(
        "SELECT id, key, value, description, updated_at, updated_by FROM system_config WHERE key = 'mixing'"
    )
    .fetch_optional(&state.db)
    .await?;

    let status = match config {
        Some(c) => c.value,
        None => serde_json::json!({"enabled": false}),
    };

    Ok(Json(ApiResponse::success(status)))
}

// Check if mixing is enabled
pub async fn is_mixing_enabled(
    state: &Arc<AppState>,
) -> Result<bool, SwapCoinError> {
    let config: Option<SystemConfig> = sqlx::query_as::<_, SystemConfig>(
        "SELECT id, key, value, description, updated_at, updated_by FROM system_config WHERE key = 'mixing'"
    )
    .fetch_optional(&state.db)
    .await?;

    match config {
        Some(c) => {
            if let Some(obj) = c.value.as_object() {
                Ok(obj.get("enabled")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(false))
            } else {
                Ok(false)
            }
        }
        None => Ok(false),
    }
}
