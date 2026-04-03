use std::sync::Arc;
use tracing::{info, warn};

use crate::bridges::{BridgeProvider, LayerZeroBridge, WormholeBridge, StargateBridge};
use crate::types::{BridgeRequest, BridgeQuote, BridgeTransaction, BridgeStatus, ChainInfo};

pub struct BridgeService {
    providers: Vec<Arc<dyn BridgeProvider>>,
}

impl BridgeService {
    pub fn new() -> anyhow::Result<Self> {
        let mut providers: Vec<Arc<dyn BridgeProvider>> = Vec::new();

        // Try to initialize each bridge provider
        if let Ok(lz) = LayerZeroBridge::new() {
            providers.push(Arc::new(lz));
            info!("LayerZero bridge initialized");
        }

        if let Ok(wh) = WormholeBridge::new() {
            providers.push(Arc::new(wh));
            info!("Wormhole bridge initialized");
        }

        if let Ok(sg) = StargateBridge::new() {
            providers.push(Arc::new(sg));
            info!("Stargate bridge initialized");
        }

        if providers.is_empty() {
            anyhow::bail!("No bridge providers could be initialized");
        }

        Ok(Self { providers })
    }

    /// Get the best bridge quote from all available providers
    pub async fn get_best_bridge_quote(&self, request: &BridgeRequest) -> anyhow::Result<BridgeQuote> {
        let mut quotes = Vec::new();

        for provider in &self.providers {
            match provider.get_quote(request).await {
                Ok(quote) => {
                    info!(
                        "Got bridge quote from {}: {} {} -> {} {} (fee: {})",
                        provider.name(),
                        quote.amount, quote.from_chain,
                        quote.to_chain, quote.to_token,
                        quote.bridge_fee
                    );
                    quotes.push(quote);
                }
                Err(e) => {
                    warn!("Bridge provider {} failed: {}", provider.name(), e);
                }
            }
        }

        if quotes.is_empty() {
            anyhow::bail!("No bridge quotes available");
        }

        // Find best quote (lowest total fee)
        let best_quote = quotes
            .into_iter()
            .min_by(|a, b| {
                let a_total = a.bridge_fee.parse::<f64>().unwrap_or(f64::MAX)
                    + a.gas_fee.parse::<f64>().unwrap_or(0.0);
                let b_total = b.bridge_fee.parse::<f64>().unwrap_or(f64::MAX)
                    + b.gas_fee.parse::<f64>().unwrap_or(0.0);
                a_total.partial_cmp(&b_total).unwrap_or(std::cmp::Ordering::Equal)
            })
            .unwrap();

        Ok(best_quote)
    }

    /// Get all bridge quotes for comparison
    pub async fn get_all_bridge_quotes(&self, request: &BridgeRequest) -> anyhow::Result<Vec<BridgeQuote>> {
        let mut quotes = Vec::new();

        for provider in &self.providers {
            if let Ok(quote) = provider.get_quote(request).await {
                quotes.push(quote);
            }
        }

        // Sort by total fee
        quotes.sort_by(|a, b| {
            let a_total = a.bridge_fee.parse::<f64>().unwrap_or(f64::MAX)
                + a.gas_fee.parse::<f64>().unwrap_or(0.0);
            let b_total = b.bridge_fee.parse::<f64>().unwrap_or(f64::MAX)
                + b.gas_fee.parse::<f64>().unwrap_or(0.0);
            a_total.partial_cmp(&b_total).unwrap_or(std::cmp::Ordering::Equal)
        });

        Ok(quotes)
    }

    /// Get supported chains
    pub fn get_supported_chains(&self) -> Vec<ChainInfo> {
        use crate::types::SUPPORTED_CHAINS;

        SUPPORTED_CHAINS
            .iter()
            .map(|(name, chain_id, symbol)| ChainInfo {
                chain_id: *chain_id as u64,
                name: name.to_string(),
                symbol: symbol.to_string(),
                rpc_url: get_rpc_url(name),
                explorer_url: get_explorer_url(name),
                is_active: true,
            })
            .collect()
    }

    /// Check if a chain pair is supported
    pub fn is_chain_pair_supported(&self, from_chain: &str, to_chain: &str) -> bool {
        if from_chain.to_lowercase() == to_chain.to_lowercase() {
            return true; // Same chain is always supported
        }

        self.providers.iter().any(|p| {
            let chains = p.supported_chains();
            chains.iter().any(|c| c.eq_ignore_ascii_case(from_chain))
                && chains.iter().any(|c| c.eq_ignore_ascii_case(to_chain))
        })
    }

    /// Get provider by name
    pub fn get_provider(&self, name: &str) -> Option<Arc<dyn BridgeProvider>> {
        self.providers
            .iter()
            .find(|p| p.name().eq_ignore_ascii_case(name))
            .cloned()
    }
}

fn get_rpc_url(chain: &str) -> String {
    match chain.to_lowercase().as_str() {
        "ethereum" => "https://eth.llamarpc.com",
        "bsc" => "https://bsc-dataseed.binance.org",
        "polygon" => "https://polygon-rpc.com",
        "arbitrum" => "https://arb1.arbitrum.io/rpc",
        "optimism" => "https://mainnet.optimism.io",
        "avalanche" => "https://api.avax.network/ext/bc/C/rpc",
        "base" => "https://mainnet.base.org",
        "zksync" => "https://mainnet.era.zksync.io",
        _ => "",
    }
    .to_string()
}

fn get_explorer_url(chain: &str) -> String {
    match chain.to_lowercase().as_str() {
        "ethereum" => "https://etherscan.io",
        "bsc" => "https://bscscan.com",
        "polygon" => "https://polygonscan.com",
        "arbitrum" => "https://arbiscan.io",
        "optimism" => "https://optimistic.etherscan.io",
        "avalanche" => "https://snowtrace.io",
        "base" => "https://basescan.org",
        "zksync" => "https://explorer.zksync.io",
        _ => "",
    }
    .to_string()
}
