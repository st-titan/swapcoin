# SwapCoin 混币服务集成指南

## 集成架构图

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              用户层                                              │
│                                                                                  │
│  用户请求: "将 1 ETH 换成 BTC（启用隐私保护）"                                   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           SwapCoin API Service                                   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Order Creation Handler                                                  │   │
│  │  1. 验证请求参数                                                         │   │
│  │  2. 检查隐私级别要求                                                     │   │
│  │  3. 创建基础订单                                                         │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                      │                                           │
│                                      ▼ (如果启用隐私)                            │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Privacy Router                                                          │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │   │
│  │  │   Standard   │  │   Enhanced   │  │   Maximum    │                  │   │
│  │  │   (无混币)   │  │   (单向)     │  │   (双向)     │                  │   │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                  │   │
│  └─────────┼─────────────────┼─────────────────┼──────────────────────────┘   │
│            │                 │                 │                                │
└────────────┼─────────────────┼─────────────────┼────────────────────────────────┘
             │                 │                 │
             ▼                 ▼                 ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          SwapCoin Mixer Service                                  │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Input Mixing Layer (存款混币)                                           │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐         │   │
│  │  │  Tornado Cash   │  │    CoinJoin     │  │  Railgun Pool   │         │   │
│  │  │  (Ethereum)     │  │  (Bitcoin)      │  │  (Multi-chain)  │         │   │
│  │  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘         │   │
│  │           └────────────────────┴────────────────────┘                  │   │
│  │                              │                                         │   │
│  │                              ▼                                         │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐  │   │
│  │  │              Mixed Fund Pool (混币后资金池)                      │  │   │
│  │  │     资金不再与原地址关联，实现输入匿名化                         │  │   │
│  │  └─────────────────────────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                      │                                           │
│                                      ▼                                           │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Swap Execution (交换执行)                                               │   │
│  │  使用混币后的资金进行跨链交换                                             │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                      │                                           │
│                                      ▼                                           │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  Output Mixing Layer (出款混币) - Maximum 级别启用                       │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐         │   │
│  │  │  Tornado Cash   │  │   Mixcoin       │  │  CoinParty      │         │   │
│  │  │  (Optional)     │  │   Service       │  │  (Optional)     │         │   │
│  │  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘         │   │
│  │           └────────────────────┴────────────────────┘                  │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           目标链网络                                             │
│                        发送最终资金到用户                                         │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 混币流程详解

### 场景 1: 标准交换（无混币）

```
用户存款地址 ──> 交换执行 ──> 用户接收地址
     │                              │
     └──────── 可直接追踪 ──────────┘
```

### 场景 2: 增强隐私（单向混币）

```
用户存款地址 ──> [混币服务] ──> 匿名地址 ──> 交换执行 ──> 用户接收地址
     │                                                        │
     └──────────────────── 无法直接追踪 ────────────────────────┘
```

### 场景 3: 最大隐私（双向混币）

```
用户存款地址 ──> [混币服务] ──> 匿名地址 ──> 交换执行 ──> [混币服务] ──> 用户接收地址
     │                                                                    │
     └──────────────────────── 完全匿名 ──────────────────────────────────┘
```

---

## 具体实现

### 1. 订单结构扩展

```rust
// crates/swapcoin-core/src/models/privacy.rs

use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// 隐私交换订单
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrivacySwapOrder {
    pub id: Uuid,
    pub base_order_id: Uuid,
    
    // 隐私配置
    pub privacy_config: PrivacyConfig,
    
    // 混币状态
    pub input_mixing: Option<MixingSession>,
    pub output_mixing: Option<MixingSession>,
    
    // 匿名性指标
    pub anonymity_score: f64,  // 0-100
    
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub completed_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrivacyConfig {
    /// 隐私级别
    pub level: PrivacyLevel,
    
    /// 最小匿名集大小
    pub min_anonymity_set: usize,
    
    /// 混币协议偏好
    pub preferred_protocol: Option<MixingProtocol>,
    
    /// 最大等待时间（混币超时）
    pub max_wait_minutes: u32,
    
    /// 是否允许部分隐私（如果完全隐私失败）
    pub allow_partial_privacy: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PrivacyLevel {
    /// 标准：不混币
    Standard,
    /// 增强：输入混币
    Enhanced,
    /// 最大：输入+输出混币
    Maximum,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MixingProtocol {
    /// 自动选择最佳协议
    Auto,
    /// Tornado Cash (EVM链)
    TornadoCash,
    /// CoinJoin (比特币)
    CoinJoin,
    /// Railgun (多链隐私层)
    Railgun,
    /// 内部混币池
    InternalPool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MixingSession {
    pub session_id: String,
    pub protocol: MixingProtocol,
    pub status: MixingStatus,
    
    /// 存款信息
    pub deposit_address: String,
    pub deposit_tx_hash: Option<String>,
    pub deposit_amount: String,
    
    /// 取款信息
    pub withdraw_address: Option<String>,
    pub withdraw_tx_hash: Option<String>,
    
    /// 当前匿名集大小
    pub current_anonymity_set: usize,
    pub target_anonymity_set: usize,
    
    /// 进度
    pub progress_percent: u8,
    pub estimated_completion: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MixingStatus {
    Pending,           // 等待存款
    Deposited,         // 已存款
    Mixing,            // 混币进行中
    Completed,         // 混币完成
    Failed,            // 混币失败
    Expired,           // 会话过期
}
```

### 2. 混币服务实现

```rust
// crates/swapcoin-mixer/src/service.rs

use std::sync::Arc;
use tokio::sync::{RwLock, mpsc};
use dashmap::DashMap;

/// 混币服务主结构
pub struct MixingService {
    /// 配置
    config: MixingConfig,
    
    /// 活跃会话
    sessions: Arc<DashMap<String, MixingSession>>,
    
    /// 协议处理器
    handlers: Arc<DashMap<MixingProtocol, Box<dyn MixingProtocolHandler>>>,
    
    /// 任务队列
    task_sender: mpsc::Sender<MixingTask>,
    
    /// 区块链客户端
    blockchain_clients: Arc<DashMap<String, Arc<dyn BlockchainClient>>>,
}

#[derive(Clone)]
pub struct MixingConfig {
    /// 默认匿名集大小
    pub default_anonymity_set: usize,
    
    /// 默认超时时间（分钟）
    pub default_timeout_minutes: u32,
    
    /// 混币费用百分比
    pub mixing_fee_percent: f64,
    
    /// 最小混币金额
    pub min_mixing_amount: String,
    
    /// 最大混币金额
    pub max_mixing_amount: String,
    
    /// 是否启用内部混币池
    pub enable_internal_pool: bool,
    
    /// Tornado Cash 合约地址
    pub tornado_contracts: HashMap<u32, String>, // chain_id -> contract
}

impl MixingService {
    pub async fn new(config: MixingConfig) -> Result<Self, MixingError> {
        let (task_sender, task_receiver) = mpsc::channel(1000);
        
        let service = Self {
            config: config.clone(),
            sessions: Arc::new(DashMap::new()),
            handlers: Arc::new(DashMap::new()),
            task_sender,
            blockchain_clients: Arc::new(DashMap::new()),
        };
        
        // 注册协议处理器
        service.register_handlers().await?;
        
        // 启动工作线程
        service.start_workers(task_receiver).await;
        
        Ok(service)
    }
    
    /// 创建混币会话
    pub async fn create_session(
        &self,
        request: CreateMixingRequest,
    ) -> Result<MixingSession, MixingError> {
        // 选择最佳协议
        let protocol = self.select_protocol(&request).await?;
        
        // 获取协议处理器
        let handler = self.handlers.get(&protocol)
            .ok_or(MixingError::ProtocolNotAvailable)?;
        
        // 创建会话
        let session = handler.create_session(request).await?;
        
        // 存储会话
        self.sessions.insert(session.session_id.clone(), session.clone());
        
        // 启动监控任务
        self.monitor_session(session.session_id.clone());
        
        Ok(session)
    }
    
    /// 选择最佳混币协议
    async fn select_protocol(
        &self,
        request: &CreateMixingRequest,
    ) -> Result<MixingProtocol, MixingError> {
        // 如果用户指定了协议，使用指定协议
        if let Some(preferred) = request.preferred_protocol {
            if self.is_protocol_available(preferred, request).await? {
                return Ok(preferred);
            }
        }
        
        // 根据链选择最佳协议
        match request.chain.as_str() {
            "bitcoin" => Ok(MixingProtocol::CoinJoin),
            "ethereum" | "bsc" | "polygon" => {
                // 检查 Tornado Cash 是否可用
                if self.config.tornado_contracts.contains_key(&request.chain_id) {
                    Ok(MixingProtocol::TornadoCash)
                } else {
                    Ok(MixingProtocol::InternalPool)
                }
            }
            _ => Ok(MixingProtocol::InternalPool),
        }
    }
    
    /// 查询混币状态
    pub async fn get_session_status(
        &self,
        session_id: &str,
    ) -> Result<MixingSession, MixingError> {
        // 先查本地缓存
        if let Some(session) = self.sessions.get(session_id) {
            // 如果还在进行中，查询最新状态
            if session.status == MixingStatus::Mixing {
                let handler = self.handlers.get(&session.protocol)
                    .ok_or(MixingError::ProtocolNotAvailable)?;
                let updated = handler.query_session(session_id).await?;
                self.sessions.insert(session_id.to_string(), updated.clone());
                return Ok(updated);
            }
            return Ok(session.clone());
        }
        
        Err(MixingError::SessionNotFound)
    }
    
    /// 等待混币完成
    pub async fn wait_for_completion(
        &self,
        session_id: &str,
        timeout: Duration,
    ) -> Result<MixingSession, MixingError> {
        let start = Instant::now();
        
        loop {
            if start.elapsed() > timeout {
                return Err(MixingError::Timeout);
            }
            
            let session = self.get_session_status(session_id).await?;
            
            match session.status {
                MixingStatus::Completed => return Ok(session),
                MixingStatus::Failed => return Err(MixingError::MixingFailed),
                MixingStatus::Expired => return Err(MixingError::SessionExpired),
                _ => {
                    sleep(Duration::from_secs(5)).await;
                }
            }
        }
    }
    
    /// 注册协议处理器
    async fn register_handlers(&self) -> Result<(), MixingError> {
        // Tornado Cash 处理器
        self.handlers.insert(
            MixingProtocol::TornadoCash,
            Box::new(TornadoCashHandler::new(self.config.clone()).await?),
        );
        
        // CoinJoin 处理器
        self.handlers.insert(
            MixingProtocol::CoinJoin,
            Box::new(CoinJoinHandler::new(self.config.clone()).await?),
        );
        
        // 内部混币池处理器
        if self.config.enable_internal_pool {
            self.handlers.insert(
                MixingProtocol::InternalPool,
                Box::new(InternalPoolHandler::new(self.config.clone()).await?),
            );
        }
        
        Ok(())
    }
}

/// 协议处理器 trait
#[async_trait]
pub trait MixingProtocolHandler: Send + Sync {
    /// 创建混币会话
    async fn create_session(
        &self,
        request: CreateMixingRequest,
    ) -> Result<MixingSession, MixingError>;
    
    /// 查询会话状态
    async fn query_session(&self, session_id: &str) -> Result<MixingSession, MixingError>;
    
    /// 提交存款证明
    async fn submit_deposit(
        &self,
        session_id: &str,
        tx_hash: &str,
    ) -> Result<(), MixingError>;
    
    /// 请求取款
    async fn request_withdrawal(
        &self,
        session_id: &str,
        recipient: &str,
    ) -> Result<String, MixingError>; // 返回取款 tx_hash
}
```

### 3. Tornado Cash 集成

```rust
// crates/swapcoin-mixer/src/tornado/mod.rs

use ethers::{
    prelude::*,
    abi::Abi,
    types::{Address, U256, H256},
};
use ethers::contract::Contract;

/// Tornado Cash 混币合约接口
abigen!(
    TornadoCash,
    r#"[
        function deposit(bytes32 _commitment) external payable nonReentrant
        function withdraw(bytes calldata _proof, bytes32 _root, bytes32 _nullifierHash, address payable _recipient, address payable _relayer, uint256 _fee, uint256 _refund) external nonReentrant
        function roots(bytes32 _root) public view returns (bool)
        function nullifierHashes(bytes32 _nullifierHash) public view returns (bool)
        function getDenomination() view returns (uint256)
    ]"#
);

/// Tornado Cash 处理器
pub struct TornadoCashHandler {
    config: MixingConfig,
    clients: HashMap<u32, Arc<Provider<Http>>>, // chain_id -> provider
    contracts: HashMap<u32, TornadoCash<Provider<Http>>>,
}

#[derive(Debug, Clone)]
pub struct TornadoProof {
    pub proof: Vec<u8>,
    pub root: [u8; 32],
    pub nullifier_hash: [u8; 32],
    pub recipient: Address,
    pub relayer: Address,
    pub fee: U256,
    pub refund: U256,
}

impl TornadoCashHandler {
    pub async fn new(config: MixingConfig) -> Result<Self, MixingError> {
        let mut clients = HashMap::new();
        let mut contracts = HashMap::new();
        
        // 初始化各链的连接
        for (chain_id, contract_address) in &config.tornado_contracts {
            let rpc_url = get_rpc_url(*chain_id);
            let provider = Provider::<Http>::try_from(rpc_url)?;
            let client = Arc::new(provider);
            
            let contract = TornadoCash::new(
                contract_address.parse::<Address>()?,
                client.clone(),
            );
            
            clients.insert(*chain_id, client);
            contracts.insert(*chain_id, contract);
        }
        
        Ok(Self {
            config,
            clients,
            contracts,
        })
    }
    
    /// 创建存款承诺
    fn generate_commitment(&self) -> (String, String) {
        // 生成随机 nullifier 和 secret
        let nullifier = hex::encode(random_bytes(31));
        let secret = hex::encode(random_bytes(31));
        
        // 计算承诺
        let commitment = keccak256(&format!("{}{}", nullifier, secret));
        
        (hex::encode(commitment), nullifier)
    }
    
    /// 生成零知识证明
    async fn generate_proof(
        &self,
        nullifier: &str,
        secret: &str,
        recipient: Address,
    ) -> Result<TornadoProof, MixingError> {
        // 使用 circom 生成的证明器
        // 这里简化处理，实际使用 snarkjs 或 rust 的 bellman 库
        
        let proof_data = generate_tornado_proof(nullifier, secret, recipient).await?;
        
        Ok(TornadoProof {
            proof: proof_data.proof,
            root: proof_data.root,
            nullifier_hash: proof_data.nullifier_hash,
            recipient,
            relayer: Address::zero(), // 不使用 relayer
            fee: U256::zero(),
            refund: U256::zero(),
        })
    }
}

#[async_trait]
impl MixingProtocolHandler for TornadoCashHandler {
    async fn create_session(
        &self,
        request: CreateMixingRequest,
    ) -> Result<MixingSession, MixingError> {
        let (commitment, nullifier) = self.generate_commitment();
        
        // 保存 nullifier 用于后续取款
        save_nullifier(&request.session_id, &nullifier).await?;
        
        let contract = self.contracts.get(&request.chain_id)
            .ok_or(MixingError::ChainNotSupported)?;
        
        // 获取存款金额（固定面额）
        let denomination = contract.get_denomination().call().await?;
        
        Ok(MixingSession {
            session_id: request.session_id,
            protocol: MixingProtocol::TornadoCash,
            status: MixingStatus::Pending,
            deposit_address: format!("0x{}" , commitment), // 实际是 commitment
            deposit_tx_hash: None,
            deposit_amount: denomination.to_string(),
            withdraw_address: None,
            withdraw_tx_hash: None,
            current_anonymity_set: 0,
            target_anonymity_set: self.config.default_anonymity_set,
            progress_percent: 0,
            estimated_completion: chrono::Utc::now() + chrono::Duration::minutes(10),
        })
    }
    
    async fn submit_deposit(
        &self,
        session_id: &str,
        tx_hash: &str,
    ) -> Result<(), MixingError> {
        // 验证交易
        // 更新会话状态
        update_session_status(session_id, MixingStatus::Mixing).await?;
        Ok(())
    }
    
    async fn request_withdrawal(
        &self,
        session_id: &str,
        recipient: &str,
    ) -> Result<String, MixingError> {
        // 获取保存的 nullifier
        let nullifier = get_nullifier(session_id).await?;
        
        // 生成证明
        let proof = self.generate_proof(&nullifier, recipient).await?;
        
        // 调用合约取款
        let contract = self.contracts.get(&get_session_chain_id(session_id).await?)
            .ok_or(MixingError::ChainNotSupported)?;
        
        let tx = contract.withdraw(
            proof.proof.into(),
            proof.root.into(),
            proof.nullifier_hash.into(),
            proof.recipient,
            proof.relayer,
            proof.fee,
            proof.refund,
        ).send().await?;
        
        let tx_hash = format!("{:?}", tx.tx_hash());
        
        // 更新会话
        update_session_status(session_id, MixingStatus::Completed).await?;
        update_withdraw_tx(session_id, &tx_hash).await?;
        
        Ok(tx_hash)
    }
}
```

### 4. 内部混币池实现

```rust
// crates/swapcoin-mixer/src/internal_pool/mod.rs

use std::collections::VecDeque;

/// 内部混币池（无需依赖外部服务）
pub struct InternalMixingPool {
    /// 资金池（按币种分类）
    pools: Arc<DashMap<String, CurrencyPool>>,
    
    /// 待处理队列
    pending_queue: Arc<RwLock<VecDeque<MixingRequest>>>,
    
    /// 配置
    config: PoolConfig,
}

pub struct CurrencyPool {
    pub currency: String,
    pub total_balance: String,
    pub pending_mixes: Vec<ActiveMix>,
    pub completed_mixes: u64,
}

pub struct ActiveMix {
    pub id: String,
    pub participants: Vec<Participant>,
    pub deadline: Instant,
    pub status: MixStatus,
}

impl InternalMixingPool {
    /// 创建新混币批次
    async fn create_batch(&self, currency: &str) -> Result<String, MixingError> {
        let batch_id = generate_batch_id();
        
        // 收集参与者
        let participants = self.collect_participants(currency).await?;
        
        if participants.len() < self.config.min_participants {
            return Err(MixingError::NotEnoughParticipants);
        }
        
        // 创建混币交易
        let tx = self.build_mixing_transaction(&participants).await?;
        
        // 多方签名
        let signed_tx = self.coordinate_signing(&tx, &participants).await?;
        
        // 广播
        self.broadcast_transaction(currency, &signed_tx).await?;
        
        Ok(batch_id)
    }
    
    /// 混币算法（类似 CoinJoin 但由平台协调）
    async fn build_mixing_transaction(
        &self,
        participants: &[Participant],
    ) -> Result<Transaction, MixingError> {
        let mut inputs = vec![];
        let mut outputs = vec![];
        
        // 固定面额
        let denomination = self.config.denomination;
        
        // 收集输入
        for p in participants {
            inputs.extend(p.inputs.clone());
        }
        
        // 创建相同金额的输出（打乱顺序）
        for p in participants {
            outputs.push(TxOut {
                address: p.output_address.clone(),
                amount: denomination,
            });
        }
        
        // 找零输出
        for p in participants {
            let total_in: f64 = p.inputs.iter().map(|i| i.amount.parse().unwrap()).sum();
            let change = total_in - denomination - FEE;
            if change > DUST_THRESHOLD {
                outputs.push(TxOut {
                    address: p.change_address.clone(),
                    amount: change.to_string(),
                });
            }
        }
        
        // 随机打乱输出顺序（关键隐私步骤）
        outputs.shuffle(&mut thread_rng());
        
        Ok(Transaction { inputs, outputs })
    }
}
```

---

## API 接口

### 创建隐私交换订单

```http
POST /api/v1/privacy-swaps
Content-Type: application/json

{
  "from_currency": "ETH",
  "to_currency": "BTC",
  "from_amount": "1.0",
  "recipient_address": "bc1q...",
  "privacy_config": {
    "level": "enhanced",
    "min_anonymity_set": 10,
    "preferred_protocol": "auto",
    "max_wait_minutes": 30
  }
}

Response:
{
  "order_id": "PRIV-ABC123",
  "status": "mixing_input",
  "privacy_level": "enhanced",
  "mixing_sessions": [
    {
      "session_id": "TOR-XYZ789",
      "protocol": "tornado_cash",
      "status": "pending_deposit",
      "deposit_address": "0x...",
      "current_anonymity_set": 5,
      "target_anonymity_set": 10,
      "estimated_completion": "2024-01-15T14:30:00Z"
    }
  ],
  "instructions": "Please send 1.0 ETH to the deposit address above. Mixing will begin once your deposit is confirmed."
}
```

### 查询隐私交换状态

```http
GET /api/v1/privacy-swaps/PRIV-ABC123

Response:
{
  "order_id": "PRIV-ABC123",
  "status": "mixing_input",
  "anonymity_score": 75,
  "mixing_sessions": [
    {
      "session_id": "TOR-XYZ789",
      "status": "mixing",
      "progress_percent": 60,
      "current_anonymity_set": 15
    }
  ],
  "timeline": [
    {"time": "...", "event": "order_created"},
    {"time": "...", "event": "input_deposit_confirmed"},
    {"time": "...", "event": "mixing_started"}
  ]
}
```

---

## 隐私保护最佳实践

### 1. 匿名性评分

```rust
/// 计算交易的匿名性评分 (0-100)
pub fn calculate_anonymity_score(
    mixing_session: &MixingSession,
) -> f64 {
    let mut score = 0.0;
    
    // 匿名集大小贡献 (0-40)
    let set_score = (mixing_session.current_anonymity_set as f64 / 50.0) * 40.0;
    score += set_score.min(40.0);
    
    // 协议强度贡献 (0-30)
    let protocol_score = match mixing_session.protocol {
        MixingProtocol::CoinParty => 30.0,
        MixingProtocol::TornadoCash => 25.0,
        MixingProtocol::CoinJoin => 20.0,
        MixingProtocol::Mixcoin => 15.0,
        MixingProtocol::InternalPool => 10.0,
        _ => 0.0,
    };
    score += protocol_score;
    
    // 时间延迟贡献 (0-20)
    // 延迟越长，时间分析越困难
    score += 20.0;
    
    // 金额标准化贡献 (0-10)
    score += 10.0;
    
    score.min(100.0)
}
```

### 2. 禁止日志政策

```rust
/// 混币服务的数据保留政策
pub struct DataRetentionPolicy;

impl DataRetentionPolicy {
    /// 会话完成后立即删除敏感数据
    pub async fn purge_session_data(session_id: &str) -> Result<(), MixingError> {
        // 删除：输入地址、输出地址、交易关联
        // 保留：交易哈希（用于审计）、时间戳
        
        let db = get_db().await?;
        
        sqlx::query(
            r#"
            UPDATE mixing_sessions 
            SET 
                deposit_address = NULL,
                withdraw_address = NULL,
                input_links = NULL,
                output_links = NULL
            WHERE session_id = $1
            "#
        )
        .bind(session_id)
        .execute(&db)
        .await?;
        
        Ok(())
    }
}
```

### 3. 抗分析措施

```rust
/// 随机化交易时间，防止时间分析
pub async fn randomize_transaction_timing(
    &self,
    base_delay: Duration,
) -> Duration {
    let jitter = Duration::from_secs(
        random_range(0, base_delay.as_secs() / 2)
    );
    
    if random_bool(0.5) {
        base_delay + jitter
    } else {
        base_delay - jitter
    }
}
```

---

## 费用结构

| 隐私级别 | 混币协议 | 服务费 | 预计时间 | 匿名集 |
|----------|----------|--------|----------|--------|
| Standard | 无 | 0.5% | 5分钟 | 1 |
| Enhanced | Tornado/CoinJoin | 0.5% + 0.1% | 15-30分钟 | 10-100 |
| Maximum | CoinParty | 0.5% + 1.0% | 30-60分钟 | 50-500 |

---

## 监控和告警

```rust
/// 混币服务监控
pub struct MixingMonitor;

impl MixingMonitor {
    /// 监控匿名集大小
    pub async fn monitor_anonymity_set(&self) {
        // 如果匿名集太小，告警并暂停新会话
    }
    
    /// 监控混币成功率
    pub async fn monitor_success_rate(&self) {
        // 如果失败率过高，检查协议问题
    }
    
    /// 检测异常模式
    pub async fn detect_anomalies(&self) {
        // 检测可能的攻击模式
        // 例如：同一用户创建过多会话
    }
}
```
