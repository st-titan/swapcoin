use std::sync::Arc;

use crate::providers::{FiatProvider, MoonPayProvider, TransakProvider};
use crate::types::*;

pub struct FiatService {
    providers: Vec<Arc<dyn FiatProvider>>,
}

impl FiatService {
    pub fn new() -> anyhow::Result<Self> {
        let mut providers: Vec<Arc<dyn FiatProvider>> = Vec::new();

        if let Ok(p) = MoonPayProvider::new() {
            providers.push(Arc::new(p));
        }
        if let Ok(p) = TransakProvider::new() {
            providers.push(Arc::new(p));
        }

        Ok(Self { providers })
    }

    /// Get best quote from all providers
    pub async fn get_best_quote(&self, request: &FiatPurchaseRequest) -> anyhow::Result<FiatQuote> {
        let mut quotes = Vec::new();

        for provider in &self.providers {
            if let Ok(quote) = provider.get_quote(request).await {
                quotes.push(quote);
            }
        }

        if quotes.is_empty() {
            anyhow::bail!("No quotes available");
        }

        // Find best quote (most crypto for fiat)
        let best = quotes
            .into_iter()
            .max_by(|a, b| {
                let a_amt: f64 = a.crypto_amount.parse().unwrap_or(0.0);
                let b_amt: f64 = b.crypto_amount.parse().unwrap_or(0.0);
                a_amt.partial_cmp(&b_amt).unwrap_or(std::cmp::Ordering::Equal)
            })
            .unwrap();

        Ok(best)
    }

    /// Get all available providers
    pub fn get_providers(&self) -> Vec<PaymentProvider> {
        self.providers.iter().map(|p| p.get_info()).collect()
    }

    /// Get widget URL for provider
    pub fn get_widget_url(&self, provider: &str, request: &FiatPurchaseRequest) -> anyhow::Result<String> {
        for p in &self.providers {
            if p.name().eq_ignore_ascii_case(provider) {
                // Provider specific URL generation
                return Ok(format!(
                    "https://buy.crypto/?provider={}&fiat={}&crypto={}&amount={}&address={}",
                    provider,
                    request.fiat_currency,
                    request.crypto_currency,
                    request.fiat_amount.as_deref().unwrap_or("100"),
                    request.crypto_address
                ));
            }
        }
        anyhow::bail!("Provider not found")
    }
}
