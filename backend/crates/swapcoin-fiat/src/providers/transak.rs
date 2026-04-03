use async_trait::async_trait;
use reqwest::Client;

use crate::providers::FiatProvider;
use crate::types::*;

/// Transak Fiat Provider
/// 
/// Transak is a fiat-to-crypto on-ramp supporting 100+ countries
/// with multiple payment methods.
pub struct TransakProvider {
    client: Client,
    api_key: String,
}

impl TransakProvider {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = std::env::var("TRANSAK_API_KEY")
            .unwrap_or_else(|_| "demo".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
        })
    }

    fn get_widget_url(&self, request: &FiatPurchaseRequest) -> String {
        format!(
            "https://global.transak.com/?apiKey={}&cryptoCurrencyCode={}&walletAddress={}&fiatCurrency={}&fiatAmount={}",
            self.api_key,
            request.crypto_currency,
            request.crypto_address,
            request.fiat_currency,
            request.fiat_amount.as_deref().unwrap_or("100")
        )
    }
}

#[async_trait]
impl FiatProvider for TransakProvider {
    fn name(&self) -> &str {
        "Transak"
    }

    fn get_info(&self) -> PaymentProvider {
        PaymentProvider {
            name: "Transak".to_string(),
            id: "transak".to_string(),
            supported_fiat: vec!["USD".to_string(), "EUR".to_string(), "GBP".to_string(), "CAD".to_string()],
            supported_crypto: vec!["BTC".to_string(), "ETH".to_string(), "USDC".to_string()],
            payment_methods: vec!["credit_card".to_string(), "debit_card".to_string(), "bank_transfer".to_string(), "apple_pay".to_string()],
            fee_percentage: 3.9,
            min_amount_usd: 25.0,
            max_amount_usd: 20000.0,
            is_active: true,
        }
    }

    async fn get_quote(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatQuote> {
        let fiat_amount: f64 = request.fiat_amount.as_deref().unwrap_or("100").parse()?;
        let fee = fiat_amount * 0.039; // 3.9% fee
        let network_fee = 2.5;
        let crypto_amount = (fiat_amount - fee - network_fee) / 3500.0;

        Ok(FiatQuote {
            fiat_currency: request.fiat_currency.clone(),
            crypto_currency: request.crypto_currency.clone(),
            fiat_amount: fiat_amount.to_string(),
            crypto_amount: format!("{:.6}", crypto_amount),
            exchange_rate: "3500.00".to_string(),
            fee_amount: fee.to_string(),
            fee_percentage: 3.9,
            network_fee: network_fee.to_string(),
            total_cost: fiat_amount.to_string(),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::minutes(10),
        })
    }

    async fn create_transaction(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatTransaction> {
        let tx_id = format!("TK-{}", uuid::Uuid::new_v4());
        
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
