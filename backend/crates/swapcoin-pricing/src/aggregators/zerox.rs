use async_trait::async_trait;
use reqwest::Client;
use std::env;

use crate::aggregators::PriceAggregator;
use crate::types::{QuoteRequest, PriceQuote, TokenInfo};

pub struct ZeroXAggregator {
    client: Client,
    api_key: String,
    base_url: String,
}

impl ZeroXAggregator {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = env::var("ZEROX_API_KEY")
            .unwrap_or_else(|_| "Your0xApiKey".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
            base_url: "https://api.0x.org".to_string(),
        })
    }

    fn chain_id_from_network(&self, network: &str) -> i32 {
        match network.to_lowercase().as_str() {
            "ethereum" | "eth" => 1,
            "bsc" | "bnb" => 56,
            "polygon" | "matic" => 137,
            "arbitrum" | "arb" => 42161,
            "optimism" | "op" => 10,
            "avalanche" | "avax" => 43114,
            "base" => 8453,
            "fantom" | "ftm" => 250,
            "celo" => 42220,
            _ => 1,
        }
    }
}

#[async_trait]
impl PriceAggregator for ZeroXAggregator {
    fn name(&self) -> &str {
        "0x"
    }

    fn priority(&self) -> i32 {
        2
    }

    async fn get_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote> {
        let chain_id = self.chain_id_from_network(
            request.from_chain.as_deref().unwrap_or("ethereum")
        );

        // Build token addresses
        let sell_token = if request.from_currency.eq_ignore_ascii_case("ETH") {
            "ETH"
        } else {
            &request.from_currency
        };

        let buy_token = if request.to_currency.eq_ignore_ascii_case("ETH") {
            "ETH"
        } else {
            &request.to_currency
        };

        let sell_amount = (request.amount.parse::<f64>()? * 1e18) as u128;

        let url = format!(
            "{}/swap/v1/quote?chainId={}&sellToken={}&buyToken={}&sellAmount={}",
            self.base_url, chain_id, sell_token, buy_token, sell_amount
        );

        let response = self
            .client
            .get(&url)
            .header("0x-api-key", &self.api_key)
            .send()
            .await?;

        if !response.status().is_success() {
            let error = response.json::<serde_json::Value>().await?;
            anyhow::bail!("0x API error: {:?}", error);
        }

        let data: serde_json::Value = response.json().await?;

        let buy_amount = data["buyAmount"]
            .as_str()
            .unwrap_or("0")
            .parse::<f64>()
            .unwrap_or(0.0) / 1e18;

        let sell_amount_f64 = request.amount.parse::<f64>()?;
        let rate = if sell_amount_f64 > 0.0 {
            buy_amount / sell_amount_f64
        } else {
            0.0
        };

        // Calculate fees
        let estimated_gas = data["gas"].as_u64().unwrap_or(0);
        let gas_price = data["gasPrice"]
            .as_str()
            .unwrap_or("0")
            .parse::<f64>()
            .unwrap_or(0.0);
        
        let network_fee_eth = (estimated_gas as f64 * gas_price) / 1e18;
        let network_fee_usd = network_fee_eth * 3500.0; // Approx ETH price

        let price_impact = data["estimatedPriceImpact"]
            .as_str()
            .unwrap_or("0");

        Ok(PriceQuote {
            from_currency: request.from_currency.clone(),
            to_currency: request.to_currency.clone(),
            from_amount: request.amount.clone(),
            to_amount: format!("{:.8}", buy_amount),
            exchange_rate: format!("{:.8}", rate),
            price_impact: price_impact.to_string(),
            service_fee: "0".to_string(),
            network_fee: format!("{:.4}", network_fee_usd),
            min_amount: format!("{:.8}", buy_amount * 0.99),
            max_amount: format!("{:.8}", buy_amount),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::seconds(60),
            estimated_time_seconds: 120,
        })
    }

    async fn get_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        // 0x has a token registry
        let url = format!("{}/swap/v1/tokens", self.base_url);
        
        let response = self
            .client
            .get(&url)
            .header("0x-api-key", &self.api_key)
            .send()
            .await?;

        if !response.status().is_success() {
            anyhow::bail!("Failed to fetch tokens from 0x");
        }

        let data: serde_json::Value = response.json().await?;
        let records = data["records"].as_array().cloned().unwrap_or_default();

        let tokens: Vec<TokenInfo> = records
            .into_iter()
            .filter_map(|t| {
                Some(TokenInfo {
                    symbol: t["symbol"].as_str()?.to_string(),
                    name: t["name"].as_str()?.to_string(),
                    address: t["address"].as_str()?.to_string(),
                    decimals: t["decimals"].as_i64()? as i32,
                    chain_id: 1,
                    logo_url: t["logoURI"].as_str().unwrap_or("").to_string(),
                    price_usd: t["price"].as_str().unwrap_or("0").to_string(),
                    change_24h: "0".to_string(),
                    volume_24h: "0".to_string(),
                })
            })
            .collect();

        Ok(tokens)
    }

    async fn health_check(&self) -> bool {
        let url = format!("{}/swap/v1/health", self.base_url);
        match self.client.get(&url).header("0x-api-key", &self.api_key).send().await {
            Ok(response) => response.status().is_success(),
            Err(_) => false,
        }
    }
}
