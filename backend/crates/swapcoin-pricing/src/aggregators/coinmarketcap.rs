use async_trait::async_trait;
use reqwest::Client;
use std::env;

use crate::aggregators::PriceAggregator;
use crate::types::{QuoteRequest, PriceQuote, TokenInfo, PriceData};

pub struct CoinMarketCapAggregator {
    client: Client,
    api_key: String,
    base_url: String,
}

impl CoinMarketCapAggregator {
    pub fn new() -> anyhow::Result<Self> {
        let api_key = env::var("CMC_API_KEY")
            .unwrap_or_else(|_| "YourCMCApiKey".to_string());
        
        Ok(Self {
            client: Client::new(),
            api_key,
            base_url: "https://pro-api.coinmarketcap.com/v1".to_string(),
        })
    }

    pub async fn get_price_data(&self, symbols: &[String]) -> anyhow::Result<Vec<PriceData>> {
        let symbols_str = symbols.join(",");
        let url = format!(
            "{}/cryptocurrency/quotes/latest?symbol={}",
            self.base_url, symbols_str
        );

        let response = self
            .client
            .get(&url)
            .header("X-CMC_PRO_API_KEY", &self.api_key)
            .send()
            .await?;

        if !response.status().is_success() {
            let error = response.text().await?;
            anyhow::bail!("CMC API error: {}", error);
        }

        let data: serde_json::Value = response.json().await?;
        let mut prices = Vec::new();

        if let Some(data_obj) = data["data"].as_object() {
            for (_, value) in data_obj {
                if let Some(quote) = value["quote"]["USD"].as_object() {
                    let symbol = value["symbol"].as_str().unwrap_or("").to_string();
                    let price = quote["price"].as_f64().unwrap_or(0.0);
                    let change_24h = quote["percent_change_24h"].as_f64().unwrap_or(0.0);
                    let volume_24h = quote["volume_24h"].as_f64().unwrap_or(0.0);

                    prices.push(PriceData {
                        symbol,
                        price_usd: price,
                        change_24h,
                        volume_24h,
                        last_updated: chrono::Utc::now(),
                    });
                }
            }
        }

        Ok(prices)
    }

    pub async fn get_all_cryptocurrencies(&self, limit: i32) -> anyhow::Result<Vec<TokenInfo>> {
        let url = format!(
            "{}/cryptocurrency/map?limit={}",
            self.base_url, limit
        );

        let response = self
            .client
            .get(&url)
            .header("X-CMC_PRO_API_KEY", &self.api_key)
            .send()
            .await?;

        if !response.status().is_success() {
            anyhow::bail!("Failed to fetch crypto list from CMC");
        }

        let data: serde_json::Value = response.json().await?;
        let mut tokens = Vec::new();

        if let Some(crypto_list) = data["data"].as_array() {
            for crypto in crypto_list {
                let symbol = crypto["symbol"].as_str().unwrap_or("").to_string();
                let name = crypto["name"].as_str().unwrap_or("").to_string();
                
                tokens.push(TokenInfo {
                    symbol,
                    name,
                    address: crypto["platform"]["token_address"]
                        .as_str()
                        .unwrap_or("")
                        .to_string(),
                    decimals: 18,
                    chain_id: 1,
                    logo_url: format!(
                        "https://s2.coinmarketcap.com/static/img/coins/64x64/{}.png",
                        crypto["id"].as_i64().unwrap_or(0)
                    ),
                    price_usd: "0".to_string(),
                    change_24h: "0".to_string(),
                    volume_24h: "0".to_string(),
                });
            }
        }

        Ok(tokens)
    }
}

#[async_trait]
impl PriceAggregator for CoinMarketCapAggregator {
    fn name(&self) -> &str {
        "CoinMarketCap"
    }

    fn priority(&self) -> i32 {
        10 // Lower priority for swaps, used mainly for price data
    }

    async fn get_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote> {
        // CMC doesn't provide swap quotes, only price data
        // Use price data to estimate
        let symbols = vec![
            request.from_currency.clone(),
            request.to_currency.clone(),
        ];

        let prices = self.get_price_data(&symbols).await?;
        
        if prices.len() < 2 {
            anyhow::bail!("Could not fetch prices for both tokens");
        }

        let from_price = prices.iter()
            .find(|p| p.symbol == request.from_currency)
            .map(|p| p.price_usd)
            .unwrap_or(0.0);

        let to_price = prices.iter()
            .find(|p| p.symbol == request.to_currency)
            .map(|p| p.price_usd)
            .unwrap_or(0.0);

        if from_price == 0.0 || to_price == 0.0 {
            anyhow::bail!("Invalid price data");
        }

        let rate = from_price / to_price;
        let from_amount = request.amount.parse::<f64>()?;
        let to_amount = from_amount * rate;

        Ok(PriceQuote {
            from_currency: request.from_currency.clone(),
            to_currency: request.to_currency.clone(),
            from_amount: request.amount.clone(),
            to_amount: format!("{:.8}", to_amount),
            exchange_rate: format!("{:.8}", rate),
            price_impact: "0".to_string(),
            service_fee: "0".to_string(),
            network_fee: "0".to_string(),
            min_amount: format!("{:.8}", to_amount * 0.98),
            max_amount: format!("{:.8}", to_amount),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::seconds(60),
            estimated_time_seconds: 120,
        })
    }

    async fn get_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        self.get_all_cryptocurrencies(1500).await
    }

    async fn health_check(&self) -> bool {
        let url = format!("{}/cryptocurrency/map?limit=1", self.base_url);
        match self.client
            .get(&url)
            .header("X-CMC_PRO_API_KEY", &self.api_key)
            .send()
            .await {
            Ok(response) => response.status().is_success(),
            Err(_) => false,
        }
    }
}
