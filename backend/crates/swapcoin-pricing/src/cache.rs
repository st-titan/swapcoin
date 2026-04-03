use dashmap::DashMap;
use chrono::{DateTime, Utc, Duration};
use std::sync::Arc;

use crate::types::{PriceQuote, PriceData};

#[derive(Clone)]
pub struct CacheEntry<T> {
    pub data: T,
    pub expires_at: DateTime<Utc>,
}

pub struct PriceCache {
    quotes: Arc<DashMap<String, CacheEntry<PriceQuote>>>,
    prices: Arc<DashMap<String, CacheEntry<PriceData>>>,
    default_ttl_seconds: i64,
}

impl PriceCache {
    pub fn new(default_ttl_seconds: i64) -> Self {
        Self {
            quotes: Arc::new(DashMap::new()),
            prices: Arc::new(DashMap::new()),
            default_ttl_seconds,
        }
    }

    pub fn get_quote(&self, key: &str) -> Option<PriceQuote> {
        self.quotes.get(key).and_then(|entry| {
            if Utc::now() < entry.expires_at {
                Some(entry.data.clone())
            } else {
                drop(entry);
                self.quotes.remove(key);
                None
            }
        })
    }

    pub fn set_quote(&self, key: &str, quote: PriceQuote, ttl_seconds: Option<i64>) {
        let ttl = Duration::seconds(ttl_seconds.unwrap_or(self.default_ttl_seconds));
        self.quotes.insert(
            key.to_string(),
            CacheEntry {
                data: quote,
                expires_at: Utc::now() + ttl,
            },
        );
    }

    pub fn get_price(&self, symbol: &str) -> Option<PriceData> {
        self.prices.get(symbol).and_then(|entry| {
            if Utc::now() < entry.expires_at {
                Some(entry.data.clone())
            } else {
                drop(entry);
                self.prices.remove(symbol);
                None
            }
        })
    }

    pub fn set_price(&self, symbol: &str, price: PriceData, ttl_seconds: Option<i64>) {
        let ttl = Duration::seconds(ttl_seconds.unwrap_or(self.default_ttl_seconds));
        self.prices.insert(
            symbol.to_string(),
            CacheEntry {
                data: price,
                expires_at: Utc::now() + ttl,
            },
        );
    }

    pub fn invalidate_quote(&self, key: &str) {
        self.quotes.remove(key);
    }

    pub fn invalidate_all_quotes(&self) {
        self.quotes.clear();
    }

    pub fn get_stats(&self) -> (usize, usize) {
        (self.quotes.len(), self.prices.len())
    }
}

impl Default for PriceCache {
    fn default() -> Self {
        Self::new(60) // 默认 60 秒缓存
    }
}
