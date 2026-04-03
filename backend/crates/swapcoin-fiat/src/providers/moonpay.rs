use async_trait::async_trait;
use reqwest::Client;

use crate::providers::FiatProvider;
use crate::types::*;

/// MoonPay Fiat Provider
/// 
/// MoonPay is a fiat on-ramp/off-ramp solution supporting 
/// credit cards, debit cards, and bank transfers.
pub struct MoonPayProvider {
    client: Client,
    api_key: String,
    base_url: String,
}

impl MoonPayProvider {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = std::env::var("MOONPAY_API_KEY")
            .unwrap_or_else(|_| "pk_test_demo".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
            base_url: "https://api.moonpay.com".to_string(),
        })
    }

    fn get_widget_url(&self, request: &FiatPurchaseRequest) -> String {
        format!(
            "https://buy.moonpay.com/?apiKey={}&currencyCode={}&walletAddress={}&baseCurrencyCode={}&baseCurrencyAmount={}",
            self.api_key,
            request.crypto_currency.to_lowercase(),
            request.crypto_address,
            request.fiat_currency.to_lowerCase(),
            request.fiat_amount.as_deref().unwrap_or("100")
        )
    }
}

#[async_trait]
impl FiatProvider for MoonPayProvider {
    fn name(&self) -> &str {
        "MoonPay"
    }

    fn get_info(&self) -> PaymentProvider {
        PaymentProvider {
            name: "MoonPay".to_string(),
            id: "moonpay".to_string(),
            supported_fiat: vec!["USD".to_string(), "EUR".to_string(), "GBP".to_string()],
            supported_crypto: vec!["BTC".to_string(), "ETH".to_string(), "USDC".to_string(), "USDT".to_string()],
            payment_methods: vec!["credit_card".to_string(), "debit_card".to_string(), "bank_transfer".to_string()],
            fee_percentage: 4.5,
            min_amount_usd: 30.0,
            max_amount_usd: 12000.0,
            is_active: true,
        }
    }

    async fn get_quote(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatQuote> {
        // Mock quote - in production, call MoonPay API
        let fiat_amount: f64 = request.fiat_amount.as_deref().unwrap_or("100").parse()?;
        let fee = fiat_amount * 0.045; // 4.5% fee
        let network_fee = 3.0; // ~$3 network fee
        let crypto_amount = (fiat_amount - fee - network_fee) / 3500.0; // Approx ETH price

        Ok(FiatQuote {
            fiat_currency: request.fiat_currency.clone(),
            crypto_currency: request.crypto_currency.clone(),
            fiat_amount: fiat_amount.to_string(),
            crypto_amount: format!("{:.6}", crypto_amount),
            exchange_rate: "3500.00".to_string(),
            fee_amount: fee.to_string(),
            fee_percentage: 4.5,
            network_fee: network_fee.to_string(),
            total_cost: fiat_amount.to_string(),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::minutes(10),
        })
    }

    async fn create_transaction(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatTransaction> {
        let tx_id = format!("MP-{}", uuid::Uuid::new_v4());
        
        Ok(FiatTransaction {
            id: tx_id.clone(),
            user_id: "user".to_string(),
            provider: self.name().to_string(),
            provider_tx_id: tx_id,
            fiat_currency: request.fiat_currency.clone(),
            fiat_amount: request.fiat_amount.clone().unwrap_or_default(),
            crypto_currency: request.crypto_currency.clone(),
            crypto_amount: "0".to_string(),
            crypto_address: request.crypto_address.clone(),
            status: FiatTransactionStatus::Pending,
            payment_method: request.payment_method.clone(),
            created_at: chrono::Utc::now(),
            updated_at: chrono::Utc::now(),
            completed_at: None,
        })
    }

    async fn check_status(&self, tx_id: &str) -> anyhow::Result<String> {
        Ok("pending".to_string())
    }
}
