use async_trait::async_trait;
use reqwest::Client;
use std::env;

use crate::aggregators::PriceAggregator;
use crate::types::{QuoteRequest, PriceQuote, TokenInfo};

pub struct OneInchAggregator {
    client: Client,
    api_key: String,
    base_url: String,
}

impl OneInchAggregator {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = env::var("ONEINCH_API_KEY")
            .unwrap_or_else(|_| "Your1inchApiKey".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
            base_url: "https://api.1inch.dev".to_string(),
        })
    }

    fn chain_id_from_network(&self, network: &str) -> u64 {
        match network.to_lowercase().as_str() {
            "ethereum" | "eth" => 1,
            "bsc" | "bnb" => 56,
            "polygon" | "matic" => 137,
            "arbitrum" | "arb" => 42161,
            "optimism" | "op" => 10,
            "avalanche" | "avax" => 43114,
            "base" => 8453,
            "zksync" => 324,
            _ => 1, // default to ethereum
        }
    }
}

#[async_trait]
impl PriceAggregator for OneInchAggregator {
    fn name(&self) -> &str {
        "1inch"
    }

    fn priority(&self) -> i32 {
        1 // 最高优先级
    }

    async fn get_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote> {
        let chain_id = self.chain_id_from_network(
            request.from_chain.as_deref().unwrap_or("ethereum")
        );

        // Token addresses (use ETH address for native tokens)
        let from_token = if request.from_currency.eq_ignore_ascii_case("ETH") {
            "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
        } else {
            &request.from_currency // In production, look up token address from symbol
        };

        let to_token = if request.to_currency.eq_ignore_ascii_case("ETH") {
            "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
        } else {
            &request.to_currency
        };

        // Convert amount to wei/smallest unit
        let amount = (request.amount.parse::<f64>()? * 1e18) as u128;

        let url = format!(
            "{}/swap/v5.2/{}/quote?src={}&dst={}&amount={}",
            self.base_url, chain_id, from_token, to_token, amount
        );

        let response = self
            .client
            .get(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .send()
            .await?;

        if !response.status().is_success() {
            let error_text = response.text().await?;
            anyhow::bail!("1inch API error: {}", error_text);
        }

        let quote_data: serde_json::Value = response.json().await?;

        // Parse response
        let to_amount = quote_data["toAmount"]
            .as_str()
            .unwrap_or("0");
        
        let to_amount_eth = to_amount.parse::<f64>().unwrap_or(0.0) / 1e18;
        let from_amount = request.amount.parse::<f64>()?;
        let rate = if from_amount > 0.0 {
            to_amount_eth / from_amount
        } else {
            0.0
        };

        let estimated_gas = quote_data["estimatedGas"]
            .as_u64()
            .unwrap_or(0);

        let gas_price = quote_data["gasPrice"]
            .as_str()
            .unwrap_or("0")
            .parse::<f64>()
            .unwrap_or(0.0) / 1e9;

        let network_fee_usd = (estimated_gas as f64 * gas_price) / 1e9 * 3500.0; // Approximate

        Ok(PriceQuote {
            from_currency: request.from_currency.clone(),
            to_currency: request.to_currency.clone(),
            from_amount: request.amount.clone(),
            to_amount: format!("{:.8}", to_amount_eth),
            exchange_rate: format!("{:.8}", rate),
            price_impact: quote_data["priceImpact"]
                .as_str()
                .unwrap_or("0")
                .to_string(),
            service_fee: "0".to_string(), // 1inch takes fee from spread
            network_fee: format!("{:.4}", network_fee_usd),
            min_amount: format!("{:.8}", to_amount_eth * 0.995), // 0.5% slippage
            max_amount: to_amount_eth.to_string(),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::seconds(60),
            estimated_time_seconds: 120,
        })
    }

    async fn get_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        // 1inch has a tokens API endpoint
        let url = format!("{}/token/v1.2/1", self.base_url);
        
        let response = self
            .client
            .get(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .send()
            .await?;

        if !response.status().is_success() {
            anyhow::bail!("Failed to fetch tokens from 1inch");
        }

        let tokens: Vec<serde_json::Value> = response.json().await?;
        
        let token_infos: Vec<TokenInfo> = tokens
            .into_iter()
            .filter_map(|t| {
                Some(TokenInfo {
                    symbol: t["symbol"].as_str()?.to_string(),
                    name: t["name"].as_str()?.to_string(),
                    address: t["address"].as_str()?.to_string(),
                    decimals: t["decimals"].as_i64()? as i32,
                    chain_id: 1,
                    logo_url: t["logoURI"].as_str().unwrap_or("").to_string(),
                    price_usd: "0".to_string(),
                    change_24h: "0".to_string(),
                    volume_24h: "0".to_string(),
                })
            })
            .collect();

        Ok(token_infos)
    }

    async fn health_check(&self) -> bool {
        let url = format!("{}/healthcheck", self.base_url);
        match self.client.get(&url).send().await {
            Ok(response) => response.status().is_success(),
            Err(_) => false,
        }
    }
}
