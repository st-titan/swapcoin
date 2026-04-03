use std::sync::Arc;
use tokio::time::{interval, Duration};
use tracing::{info, warn, error};

use crate::aggregators::{PriceAggregator, OneInchAggregator, ZeroXAggregator, ParaSwapAggregator, CoinMarketCapAggregator};
use crate::cache::PriceCache;
use crate::types::{QuoteRequest, PriceQuote, AggregatedQuote, PriceData, TokenInfo, RateType};

pub struct PricingService {
    aggregators: Vec<Arc<dyn PriceAggregator>>,
    cache: Arc<PriceCache>,
}

impl PricingService {
    pub fn new() -> anyhow::Result<Self> {
        let cache = Arc::new(PriceCache::new(60)); // 60 seconds default TTL

        let mut aggregators: Vec<Arc<dyn PriceAggregator>> = Vec::new();

        // Try to initialize each aggregator
        match OneInchAggregator::new() {
            Ok(agg) => aggregators.push(Arc::new(agg)),
            Err(e) => warn!("Failed to initialize 1inch: {}", e),
        }

        match ZeroXAggregator::new() {
            Ok(agg) => aggregators.push(Arc::new(agg)),
            Err(e) => warn!("Failed to initialize 0x: {}", e),
        }

        match ParaSwapAggregator::new() {
            Ok(agg) => aggregators.push(Arc::new(agg)),
            Err(e) => warn!("Failed to initialize ParaSwap: {}", e),
        }

        match CoinMarketCapAggregator::new() {
            Ok(agg) => aggregators.push(Arc::new(agg)),
            Err(e) => warn!("Failed to initialize CMC: {}", e),
        }

        if aggregators.is_empty() {
            anyhow::bail!("No price aggregators could be initialized");
        }

        // Sort by priority
        aggregators.sort_by_key(|a| a.priority());

        info!("PricingService initialized with {} aggregators", aggregators.len());

        Ok(Self { aggregators, cache })
    }

    /// Get the best quote from all available aggregators
    pub async fn get_best_quote(&self, request: &QuoteRequest) -> anyhow::Result<PriceQuote> {
        // Check cache first
        let cache_key = format!(
            "{}:{}:{}:{}:{}",
            request.from_currency,
            request.to_currency,
            request.from_chain.as_deref().unwrap_or("ethereum"),
            request.to_chain.as_deref().unwrap_or("ethereum"),
            request.amount
        );

        if let Some(cached) = self.cache.get_quote(&cache_key) {
            info!("Returning cached quote for {} -> {}", 
                request.from_currency, request.to_currency);
            return Ok(cached);
        }

        // Fetch from all aggregators concurrently
        let mut tasks = Vec::new();
        
        for aggregator in &self.aggregators {
            let agg = Arc::clone(aggregator);
            let req = QuoteRequest {
                from_currency: request.from_currency.clone(),
                to_currency: request.to_currency.clone(),
                from_chain: request.from_chain.clone(),
                to_chain: request.to_chain.clone(),
                amount: request.amount.clone(),
                rate_type: request.rate_type.clone(),
                recipient_address: request.recipient_address.clone(),
            };
            
            let task = tokio::spawn(async move {
                match agg.get_quote(&req).await {
                    Ok(quote) => {
                        info!("Got quote from {}: {} {} -> {} {}",
                            agg.name(),
                            quote.from_amount, quote.from_currency,
                            quote.to_amount, quote.to_currency
                        );
                        Some(quote)
                    }
                    Err(e) => {
                        warn!("Aggregator {} failed: {}", agg.name(), e);
                        None
                    }
                }
            });
            
            tasks.push(task);
        }

        // Wait for all quotes with timeout
        let timeout = Duration::from_secs(5);
        let results = tokio::time::timeout(
            timeout,
            futures::future::join_all(tasks)
        ).await;

        let mut quotes = Vec::new();
        
        match results {
            Ok(results) => {
                for result in results {
                    if let Ok(Some(quote)) = result {
                        quotes.push(quote);
                    }
                }
            }
            Err(_) => {
                warn!("Quote aggregation timed out");
            }
        }

        if quotes.is_empty() {
            anyhow::bail!("No quotes available from any aggregator");
        }

        // Find best quote (highest to_amount)
        let best_quote = quotes
            .iter()
            .max_by(|a, b| {
                let a_amount = a.to_amount.parse::<f64>().unwrap_or(0.0);
                let b_amount = b.to_amount.parse::<f64>().unwrap_or(0.0);
                a_amount.partial_cmp(&b_amount).unwrap_or(std::cmp::Ordering::Equal)
            })
            .cloned()
            .unwrap();

        // Cache the result
        self.cache.set_quote(&cache_key, best_quote.clone(), Some(30));

        Ok(best_quote)
    }

    /// Get all quotes for comparison
    pub async fn get_all_quotes(&self, request: &QuoteRequest) -> anyhow::Result<AggregatedQuote> {
        let start = std::time::Instant::now();
        
        let mut tasks = Vec::new();
        
        for (idx, aggregator) in self.aggregators.iter().enumerate() {
            let agg = Arc::clone(aggregator);
            let req = QuoteRequest {
                from_currency: request.from_currency.clone(),
                to_currency: request.to_currency.clone(),
                from_chain: request.from_chain.clone(),
                to_chain: request.to_chain.clone(),
                amount: request.amount.clone(),
                rate_type: request.rate_type.clone(),
                recipient_address: request.recipient_address.clone(),
            };
            
            let task = tokio::spawn(async move {
                match agg.get_quote(&req).await {
                    Ok(quote) => Some((idx, quote)),
                    Err(_) => None,
                }
            });
            
            tasks.push(task);
        }

        let results = futures::future::join_all(tasks).await;
        
        let mut quotes = Vec::new();
        let mut best_idx = 0;
        let mut best_amount = 0.0;

        for result in results {
            if let Ok(Some((idx, quote))) = result {
                let amount = quote.to_amount.parse::<f64>().unwrap_or(0.0);
                if amount > best_amount {
                    best_amount = amount;
                    best_idx = quotes.len();
                }
                quotes.push(quote);
            }
        }

        let elapsed_ms = start.elapsed().as_millis() as i64;

        Ok(AggregatedQuote {
            quotes,
            best_quote_index: best_idx,
            comparison_time_ms: elapsed_ms,
        })
    }

    /// Get price data for a symbol
    pub async fn get_price(&self, symbol: &str) -> anyhow::Result<PriceData> {
        // Check cache first
        if let Some(cached) = self.cache.get_price(symbol) {
            return Ok(cached);
        }

        // For now, return mock price data
        // In production, integrate with CoinMarketCap or other price API
        let price = PriceData {
            symbol: symbol.to_string(),
            price_usd: 100.0, // Mock price
            change_24h: 5.0,
            volume_24h: 1000000.0,
            last_updated: chrono::Utc::now(),
        };

        self.cache.set_price(symbol, price.clone(), Some(300));
        Ok(price)
    }

    /// Get all supported tokens
    pub async fn get_supported_tokens(&self) -> anyhow::Result<Vec<TokenInfo>> {
        // Aggregate from all aggregators
        let mut all_tokens = Vec::new();
        
        for aggregator in &self.aggregators {
            match aggregator.get_tokens().await {
                Ok(tokens) => all_tokens.extend(tokens),
                Err(e) => warn!("Failed to get tokens from {}: {}", aggregator.name(), e),
            }
        }

        // Remove duplicates by symbol
        let mut seen = std::collections::HashSet::new();
        all_tokens.retain(|t| seen.insert(t.symbol.clone()));

        Ok(all_tokens)
    }

    /// Health check for all aggregators
    pub async fn health_check(&self) -> Vec<(String, bool)> {
        let mut results = Vec::new();
        
        for aggregator in &self.aggregators {
            let name = aggregator.name().to_string();
            let healthy = aggregator.health_check().await;
            results.push((name, healthy));
        }
        
        results
    }

    /// Start background price update task
    pub fn start_price_updater(&self) {
        let cache = Arc::clone(&self.cache);
        
        tokio::spawn(async move {
            let mut ticker = interval(Duration::from_secs(300)); // Every 5 minutes
            
            loop {
                ticker.tick().await;
                
                let (quotes, prices) = cache.get_stats();
                info!("Price cache stats: {} quotes, {} prices", quotes, prices);
            }
        });
    }
}


