use async_trait::async_trait;
use reqwest::Client;

use crate::aggregators::PriceAggregator;
use crate::types::{QuoteRequest, PriceQuote, TokenInfo};

pub struct ParaSwapAggregator {
    client: Client,
    base_url: String,
    partner: String,
}

impl ParaSwapAggregator {
    pub fn new() -> anyhow::Result<Self> {
        Ok(Self {
            client: Client::new(),
            base_url: "https://api.paraswap.io".to_string(),
            partner: "swapcoin".to_string(),
        })
    }

    fn network_id_from_chain(&self, network: &str) -> i32 {
        match network.to_lowercase().as_str() {
            "ethereum" | "eth" => 1,
            "bsc" | "bnb" => 56,
            "polygon" | "matic" => 137,
            "arbitrum" | "arb" => 42161,
            "optimism" | "op" => 10,
            "avalanche" | "avax" => 43114,
            "base" => 8453,
            "fantom" | "ftm" => 250,
            "zksync" => 324,
            "linea" => 59144,
            _ => 1,
        }
    }
}

#[async_trait]
impl PriceAggregator for ParaSwapAggregator {
    fn name(&self) -> &str {
        "ParaSwap"
    }

    fn priority(&self) -> i32 {
        3
    }

    async fn get_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote> {
        let network = self.network_id_from_chain(
            request.from_chain.as_deref().unwrap_or("ethereum")
        );

        // Token addresses
        let src_token = if request.from_currency.eq_ignore_ascii_case("ETH") {
            "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
        } else {
            &request.from_currency
        };

        let dest_token = if request.to_currency.eq_ignore_ascii_case("ETH") {
            "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE"
        } else {
            &request.to_currency
        };

        let src_amount = (request.amount.parse::<f64>()? * 1e18) as u128;

        let url = format!(
            "{}/prices/?srcToken={}&destToken={}&srcAmount={}&side=SELL&network={}&partner={}",
            self.base_url, src_token, dest_token, src_amount, network, self.partner
        );

        let response = self.client.get(&url).send().await?;

        if !response.status().is_success() {
            let error = response.text().await?;
            anyhow::bail!("ParaSwap API error: {}", error);
        }

        let data: serde_json::Value = response.json().await?;
        
        let price_route = data["priceRoute"].as_object()
            .ok_or_else(|| anyhow::anyhow!("No priceRoute in response"))?;

        let dest_amount = price_route["destAmount"]
            .as_str()
            .unwrap_or("0")
            .parse::<f64>()
            .unwrap_or(0.0) / 1e18;

        let src_amount_f64 = request.amount.parse::<f64>()?;
        let rate = if src_amount_f64 > 0.0 {
            dest_amount / src_amount_f64
        } else {
            0.0
        };

        // Get fees from the best route
        let best_route = price_route["bestRoute"].as_array()
            .and_then(|arr| arr.first());

        let gas_cost_usd = best_route
            .and_then(|r| r["gasCostUSD"].as_str())
            .unwrap_or("0")
            .parse::<f64>()
            .unwrap_or(0.0);

        Ok(PriceQuote {
            from_currency: request.from_currency.clone(),
            to_currency: request.to_currency.clone(),
            from_amount: request.amount.clone(),
            to_amount: format!("{:.8}", dest_amount),
            exchange_rate: format!("{:.8}", rate),
            price_impact: price_route["priceImpact"]
                .as_str()
                .unwrap_or("0")
                .to_string(),
            service_fee: "0".to_string(),
            network_fee: format!("{:.4}", gas_cost_usd),
            min_amount: format!("{:.8}", dest_amount * 0.99),
            max_amount: format!("{:.8}", dest_amount),
            provider: self.name().to_string(),
            valid_until: chrono::Utc::now() + chrono::Duration::seconds(60),
            estimated_time_seconds: 120,
        })
    }

    async fn get_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        // ParaSwap has tokens endpoint per network
        let url = format!("{}/tokens/1", self.base_url);
        
        let response = self.client.get(&url).send().await?;

        if !response.status().is_success() {
            anyhow::bail!("Failed to fetch tokens from ParaSwap");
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
                    logo_url: t["img"].as_str().unwrap_or("").to_string(),
                    price_usd: t["priceUSD"].as_str().unwrap_or("0").to_string(),
                    change_24h: "0".to_string(),
                    volume_24h: "0".to_string(),
                })
            })
            .collect();

        Ok(token_infos)
    }

    async fn health_check(&self) -> bool {
        let url = format!("{}/health", self.base_url);
        match self.client.get(&url).send().await {
            Ok(response) => response.status().is_success(),
            Err(_) => false,
        }
    }
}
