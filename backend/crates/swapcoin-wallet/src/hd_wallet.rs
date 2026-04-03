use ethers::signers::{LocalWallet, Signer};
use ethers::types::{Address, U256, TransactionRequest, Bytes};
use ethers::utils::hex;
use bip32::{Mnemonic, XPrv};
use bip39::Seed;
use std::str::FromStr;
use tracing::{info, error};

pub struct HDWallet {
    master_key: XPrv,
    derivation_path: String,
}

#[derive(Debug, Clone)]
pub struct DerivedWallet {
    pub index: u32,
    pub address: Address,
    pub private_key: String,
    pub path: String,
}

impl HDWallet {
    /// Create new wallet from mnemonic
    pub fn from_mnemonic(mnemonic: &str, password: Option<&str>) -> anyhow::Result<Self> {
        let mnemonic = Mnemonic::new(mnemonic, Default::default())
            .map_err(|e| anyhow::anyhow!("Invalid mnemonic: {}", e))?;
        
        let seed = mnemonic.to_seed(password.unwrap_or(""));
        let master_key = XPrv::new(seed)
            .map_err(|e| anyhow::anyhow!("Failed to derive master key: {}", e))?;
        
        Ok(Self {
            master_key,
            derivation_path: "m/44'/60'/0'/0".to_string(), // Ethereum BIP44 path
        })
    }
    
    /// Create new random wallet
    pub fn generate_new() -> anyhow::Result<(Self, String)> {
        let mnemonic = Mnemonic::random(Default::default());
        let phrase = mnemonic.phrase().to_string();
        
        let wallet = Self::from_mnemonic(&phrase, None)?;
        
        Ok((wallet, phrase))
    }
    
    /// Derive wallet at specific index
    pub fn derive_wallet(&self, index: u32) -> anyhow::Result<DerivedWallet> {
        let path = format!("{}/{}", self.derivation_path, index);
        
        // Parse derivation path
        let derivation_path: bip32::DerivationPath = path.parse()
            .map_err(|e| anyhow::anyhow!("Invalid derivation path: {}", e))?;
        
        // Derive child key
        let child_key = self.master_key.derive_from_path(&derivation_path)
            .map_err(|e| anyhow::anyhow!("Failed to derive child key: {}", e))?;
        
        // Get private key bytes
        let private_key_bytes = child_key.private_key().as_bytes();
        
        // Create ethers wallet from private key
        let wallet = LocalWallet::from_bytes(private_key_bytes)
            .map_err(|e| anyhow::anyhow!("Failed to create wallet: {}", e))?;
        
        let address = wallet.address();
        let private_key_hex = hex::encode(private_key_bytes);
        
        Ok(DerivedWallet {
            index,
            address,
            private_key: format!("0x{}", private_key_hex),
            path,
        })
    }
    
    /// Derive multiple wallets
    pub fn derive_wallets(&self, start_index: u32, count: u32) -> anyhow::Result<Vec<DerivedWallet>> {
        let mut wallets = Vec::new();
        
        for i in start_index..(start_index + count) {
            match self.derive_wallet(i) {
                Ok(wallet) => wallets.push(wallet),
                Err(e) => error!("Failed to derive wallet at index {}: {}", i, e),
            }
        }
        
        Ok(wallets)
    }
    
    /// Sign a transaction
    pub fn sign_transaction(&self, index: u32, tx: TransactionRequest) -> anyhow::Result<Bytes> {
        let derived = self.derive_wallet(index)?;
        
        let wallet = LocalWallet::from_str(&derived.private_key)
            .map_err(|e| anyhow::anyhow!("Failed to load wallet: {}", e))?;
        
        // Note: In async context, use sign_transaction. Here we just return the wallet
        // The actual signing should be done in async context
        info!("Prepared transaction signing for address {:?}", derived.address);
        
        Ok(Bytes::default())
    }
    
    /// Set custom derivation path
    pub fn with_derivation_path(mut self, path: &str) -> Self {
        self.derivation_path = path.to_string();
        self
    }
}

/// Wallet service for managing multiple HD wallets
pub struct WalletService {
    wallets: std::collections::HashMap<String, HDWallet>,
    next_index: std::collections::HashMap<String, u32>,
}

impl WalletService {
    pub fn new() -> Self {
        Self {
            wallets: std::collections::HashMap::new(),
            next_index: std::collections::HashMap::new(),
        }
    }
    
    /// Add a wallet with a name
    pub fn add_wallet(&mut self, name: &str, wallet: HDWallet) {
        self.wallets.insert(name.to_string(), wallet);
        self.next_index.insert(name.to_string(), 0);
    }
    
    /// Get next available address for a wallet
    pub fn get_next_address(&mut self, wallet_name: &str) -> anyhow::Result<Address> {
        let wallet = self.wallets.get(wallet_name)
            .ok_or_else(|| anyhow::anyhow!("Wallet {} not found", wallet_name))?;
        
        let index = *self.next_index.get(wallet_name).unwrap_or(&0);
        let derived = wallet.derive_wallet(index)?;
        
        self.next_index.insert(wallet_name.to_string(), index + 1);
        
        info!("Generated new address at index {}: {:?}", index, derived.address);
        
        Ok(derived.address)
    }
    
    /// Get wallet info including address and derivation path
    pub fn get_wallet_info(&self, wallet_name: &str, index: u32) -> anyhow::Result<DerivedWallet> {
        let wallet = self.wallets.get(wallet_name)
            .ok_or_else(|| anyhow::anyhow!("Wallet {} not found", wallet_name))?;
        
        wallet.derive_wallet(index)
    }
    
    /// Get the private key for a specific address
    pub fn get_private_key(&self, wallet_name: &str, index: u32) -> anyhow::Result<String> {
        let derived = self.get_wallet_info(wallet_name, index)?;
        Ok(derived.private_key)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_wallet_generation() {
        let (wallet, mnemonic) = HDWallet::generate_new().unwrap();
        assert!(!mnemonic.is_empty());
        
        // Derive first wallet
        let derived = wallet.derive_wallet(0).unwrap();
        assert_ne!(derived.address, Address::zero());
        assert!(derived.private_key.starts_with("0x"));
        
        // Same mnemonic should produce same address
        let wallet2 = HDWallet::from_mnemonic(&mnemonic, None).unwrap();
        let derived2 = wallet2.derive_wallet(0).unwrap();
        assert_eq!(derived.address, derived2.address);
    }
    
    #[test]
    fn test_derivation_path() {
        let mnemonic = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
        let wallet = HDWallet::from_mnemonic(mnemonic, None).unwrap();
        
        // Different indices should produce different addresses
        let derived0 = wallet.derive_wallet(0).unwrap();
        let derived1 = wallet.derive_wallet(1).unwrap();
        
        assert_ne!(derived0.address, derived1.address);
    }
}
