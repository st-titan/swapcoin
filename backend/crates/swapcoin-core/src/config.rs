use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct SystemConfig {
    pub id: Uuid,
    pub key: String,
    pub value: serde_json::Value,
    pub description: Option<String>,
    pub updated_at: DateTime<Utc>,
    pub updated_by: Option<Uuid>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MixingConfig {
    pub enabled: bool,
    pub min_anonymity_set: i32,
    pub max_anonymity_set: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeeConfig {
    pub standard_rate: f64,
    pub enhanced_rate: f64,
    pub maximum_rate: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LimitConfig {
    pub min_amount_usd: f64,
    pub max_amount_usd: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MaintenanceConfig {
    pub enabled: bool,
    pub message: String,
}

impl SystemConfig {
    pub fn as_mixing_config(&self) -> Option<MixingConfig> {
        if self.key == "mixing" {
            serde_json::from_value(self.value.clone()).ok()
        } else {
            None
        }
    }

    pub fn as_fee_config(&self) -> Option<FeeConfig> {
        if self.key == "fees" {
            serde_json::from_value(self.value.clone()).ok()
        } else {
            None
        }
    }

    pub fn as_limit_config(&self) -> Option<LimitConfig> {
        if self.key == "limits" {
            serde_json::from_value(self.value.clone()).ok()
        } else {
            None
        }
    }

    pub fn as_maintenance_config(&self) -> Option<MaintenanceConfig> {
        if self.key == "maintenance" {
            serde_json::from_value(self.value.clone()).ok()
        } else {
            None
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateConfigRequest {
    pub value: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MixingToggleRequest {
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConfigItem {
    pub key: String,
    pub value: serde_json::Value,
    pub description: String,
    pub updated_at: DateTime<Utc>,
}
