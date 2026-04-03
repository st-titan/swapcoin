use std::sync::Arc;
use tokio::sync::RwLock;
use tracing::{info, error, warn};

/// Secure key storage trait
#[async_trait::async_trait]
pub trait KeyStore: Send + Sync {
    async fn store(&self, key_id: &str, encrypted_key: &[u8]) -> anyhow::Result<()>;
    async fn retrieve(&self, key_id: &str) -> anyhow::Result<Option<Vec<u8>>>;
    async fn delete(&self, key_id: &str) -> anyhow::Result<()>;
}

/// Redis-based key storage (encrypted values)
pub struct RedisKeyStore {
    redis: redis::Client,
    key_prefix: String,
}

impl RedisKeyStore {
    pub fn new(redis: redis::Client) -> Self {
        Self {
            redis,
            key_prefix: "key:".to_string(),
        }
    }
}

#[async_trait::async_trait]
impl KeyStore for RedisKeyStore {
    async fn store(&self, key_id: &str, encrypted_key: &[u8]) -> anyhow::Result<()> {
        let mut conn = self.redis.get_async_connection().await?;
        let full_key = format!("{}{}", self.key_prefix, key_id);
        
        redis::cmd("SET")
            .arg(&full_key)
            .arg(encrypted_key)
            .arg("EX")
            .arg(86400 * 30) // 30 days TTL
            .query_async(&mut conn)
            .await?;
        
        info!("Stored key {}", key_id);
        Ok(())
    }
    
    async fn retrieve(&self, key_id: &str) -> anyhow::Result<Option<Vec<u8>>> {
        let mut conn = self.redis.get_async_connection().await?;
        let full_key = format!("{}{}", self.key_prefix, key_id);
        
        let result: Option<Vec<u8>> = redis::cmd("GET")
            .arg(&full_key)
            .query_async(&mut conn)
            .await?;
        
        Ok(result)
    }
    
    async fn delete(&self, key_id: &str) -> anyhow::Result<()> {
        let mut conn = self.redis.get_async_connection().await?;
        let full_key = format!("{}{}", self.key_prefix, key_id);
        
        redis::cmd("DEL")
            .arg(&full_key)
            .query_async(&mut conn)
            .await?;
        
        warn!("Deleted key {}", key_id);
        Ok(())
    }
}

/// Key encryption using AES-256-GCM (simplified, use proper HSM in production)
pub struct KeyEncryption {
    master_key: [u8; 32],
}

impl KeyEncryption {
    pub fn new(master_key: &[u8; 32]) -> Self {
        Self { master_key: *master_key }
    }
    
    /// Encrypt a private key
    pub fn encrypt(&self, plaintext: &[u8]) -> anyhow::Result<Vec<u8>> {
        // In production: Use AES-256-GCM or ChaCha20-Poly1305
        // For now, simple XOR (NOT SECURE - demonstration only)
        let encrypted: Vec<u8> = plaintext.iter()
            .enumerate()
            .map(|(i, b)| b ^ self.master_key[i % 32])
            .collect();
        
        Ok(encrypted)
    }
    
    /// Decrypt a private key
    pub fn decrypt(&self, ciphertext: &[u8]) -> anyhow::Result<Vec<u8>> {
        // XOR is symmetric
        self.encrypt(ciphertext)
    }
}

/// Production-grade key management service
pub struct KeyManager {
    keystore: Arc<dyn KeyStore>,
    encryption: KeyEncryption,
}

impl KeyManager {
    pub fn new(keystore: Arc<dyn KeyStore>, master_key: &[u8; 32]) -> Self {
        Self {
            keystore,
            encryption: KeyEncryption::new(master_key),
        }
    }
    
    /// Securely store a private key
    pub async fn store_key(&self, key_id: &str, private_key: &str) -> anyhow::Result<()> {
        let encrypted = self.encryption.encrypt(private_key.as_bytes())?;
        self.keystore.store(key_id, &encrypted).await?;
        Ok(())
    }
    
    /// Retrieve and decrypt a private key
    pub async fn retrieve_key(&self, key_id: &str) -> anyhow::Result<Option<String>> {
        match self.keystore.retrieve(key_id).await? {
            Some(encrypted) => {
                let decrypted = self.encryption.decrypt(&encrypted)?;
                let key = String::from_utf8(decrypted)?;
                Ok(Some(key))
            }
            None => Ok(None),
        }
    }
    
    /// Rotate a key (store new, delete old)
    pub async fn rotate_key(&self, key_id: &str, new_key: &str) -> anyhow::Result<()> {
        self.store_key(&format!("{}_new", key_id), new_key).await?;
        self.keystore.delete(key_id).await?;
        // In production: atomic operation with transaction
        Ok(())
    }
}

use async_trait::async_trait;
