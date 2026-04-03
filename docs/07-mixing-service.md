# SwapCoin 混币服务设计

## 一、混币技术概述

### 1.1 为什么需要混币

在区块链上，所有交易都是公开透明的。通过分析交易图谱，可以追踪资金流向：

```
用户A -> 交易所 -> 用户B
  ↑                    ↓
  └────  可追溯  ──────┘
```

混币服务通过将多个用户的资金混合在一起，打破这种关联性：

```
用户A ──┐
用户B ──┼──> 混币池 ──> 新地址A (无法关联原地址)
用户C ──┘         ──> 新地址B
                  ──> 新地址C
```

### 1.2 混币协议对比

| 协议 | 类型 | 信任模型 | 复杂度 | 适用场景 |
|------|------|----------|--------|----------|
| **CoinJoin** | 去中心化 | 无需信任 | 中 | BTC 隐私交易 |
| **Mixcoin** | 中心化 | 半信任 | 低 | 快速混币 |
| **CoinParty** | 去中心化 | 无需信任 | 高 | 高隐私需求 |

---

## 二、三种混币协议实现

### 2.1 CoinJoin 协议（比特币）

#### 原理
多个用户共同创建一个多输入多输出（MIMO）交易，每个输入来自不同用户，每个输出金额相同，无法确定哪个输出属于哪个输入。

```
输入:                    输出:
┌──────────┐
│ 用户A: 1BTC  │───┐
├──────────┤   │    ┌──────────┐
│ 用户B: 1BTC  │───┼───>│ 0.99 BTC │ (用户A新地址)
├──────────┤   │    ├──────────┤
│ 用户C: 1BTC  │───┼───>│ 0.99 BTC │ (用户B新地址)
└──────────┤   │    ├──────────┤
             └──>│ 0.99 BTC │ (用户C新地址)
                  └──────────┘
                   0.03 BTC (矿工费)
```

#### 实现方案

```rust
// crates/swapcoin-mixer/src/coinjoin/mod.rs

use bitcoin::{Transaction, TxIn, TxOut, Address, Amount};
use std::collections::HashMap;

/// CoinJoin 混币会话
pub struct CoinJoinSession {
    pub session_id: String,
    pub denomination: Amount,           // 混币面额 (如 0.1 BTC)
    pub participants: Vec<Participant>,
    pub status: CoinJoinStatus,
    pub created_at: u64,
    pub timeout: u64,
}

pub struct Participant {
    pub id: String,
    pub input_txos: Vec<(OutPoint, Amount)>,  // 输入 UTXO
    pub output_address: Address,              // 输出地址
    pub change_address: Option<Address>,      // 找零地址
    pub blinded_signature: Option<Vec<u8>>,   // 盲签名
}

#[derive(Debug, Clone)]
pub enum CoinJoinStatus {
    AcceptingInputs,    // 接受输入
    Signing,            // 签名阶段
    Broadcasting,       // 广播交易
    Completed,          // 完成
    Failed,             // 失败
}

impl CoinJoinSession {
    /// 创建新会话
    pub fn new(denomination: Amount, timeout_secs: u64) -> Self {
        Self {
            session_id: generate_session_id(),
            denomination,
            participants: vec![],
            status: CoinJoinStatus::AcceptingInputs,
            created_at: current_timestamp(),
            timeout: current_timestamp() + timeout_secs,
        }
    }
    
    /// 添加参与者
    pub fn add_participant(&mut self, participant: Participant) -> Result<(), MixingError> {
        if self.status != CoinJoinStatus::AcceptingInputs {
            return Err(MixingError::SessionClosed);
        }
        
        // 验证输入金额
        let total_input: Amount = participant.input_txos.iter()
            .map(|(_, amt)| *amt)
            .sum();
        
        if total_input < self.denomination {
            return Err(MixingError::InsufficientFunds);
        }
        
        self.participants.push(participant);
        
        // 达到人数后进入签名阶段
        if self.participants.len() >= COINJOIN_MIN_PARTICIPANTS {
            self.status = CoinJoinStatus::Signing;
        }
        
        Ok(())
    }
    
    /// 构建 CoinJoin 交易
    pub fn build_transaction(&self) -> Result<Transaction, MixingError> {
        if self.participants.len() < COINJOIN_MIN_PARTICIPANTS {
            return Err(MixingError::NotEnoughParticipants);
        }
        
        let mut tx = Transaction {
            version: 2,
            lock_time: 0,
            input: vec![],
            output: vec![],
        };
        
        // 添加所有输入
        for participant in &self.participants {
            for (outpoint, _) in &participant.input_txos {
                tx.input.push(TxIn {
                    previous_output: *outpoint,
                    script_sig: Script::new(),
                    sequence: 0xFFFFFFFF,
                    witness: Witness::new(),
                });
            }
        }
        
        // 添加混币输出（相同金额）
        for participant in &self.participants {
            tx.output.push(TxOut {
                value: self.denomination.as_sat(),
                script_pubkey: participant.output_address.script_pubkey(),
            });
        }
        
        // 添加找零输出
        for participant in &self.participants {
            let total_input: Amount = participant.input_txos.iter()
                .map(|(_, amt)| *amt)
                .sum();
            
            let change = total_input - self.denomination - COINJOIN_FEE;
            if change > Amount::from_sat(DUST_LIMIT) {
                if let Some(change_addr) = &participant.change_address {
                    tx.output.push(TxOut {
                        value: change.as_sat(),
                        script_pubkey: change_addr.script_pubkey(),
                    });
                }
            }
        }
        
        // 随机打乱输出顺序（关键！）
        tx.output.shuffle(&mut thread_rng());
        
        Ok(tx)
    }
}

/// CoinJoin 服务器
pub struct CoinJoinServer {
    sessions: Arc<RwLock<HashMap<String, CoinJoinSession>>>,
    bitcoin_rpc: Arc<BitcoinRpcClient>,
}

impl CoinJoinServer {
    /// 创建新混币会话
    pub async fn create_session(&self, denomination: Amount) -> Result<String, MixingError> {
        let session = CoinJoinSession::new(denomination, COINJOIN_TIMEOUT);
        let session_id = session.session_id.clone();
        
        self.sessions.write().await.insert(session_id.clone(), session);
        
        // 启动超时检查
        let sessions = self.sessions.clone();
        tokio::spawn(async move {
            sleep(Duration::from_secs(COINJOIN_TIMEOUT)).await;
            if let Some(session) = sessions.write().await.remove(&session_id) {
                if session.status != CoinJoinStatus::Completed {
                    log::warn!("CoinJoin session {} timed out", session_id);
                }
            }
        });
        
        Ok(session_id)
    }
    
    /// 提交输入
    pub async fn submit_inputs(
        &self,
        session_id: &str,
        inputs: Vec<(OutPoint, Amount)>,
        output_address: Address,
        change_address: Option<Address>,
    ) -> Result<(), MixingError> {
        let mut sessions = self.sessions.write().await;
        let session = sessions.get_mut(session_id)
            .ok_or(MixingError::SessionNotFound)?;
        
        let participant = Participant {
            id: generate_participant_id(),
            input_txos: inputs,
            output_address,
            change_address,
            blinded_signature: None,
        };
        
        session.add_participant(participant)
    }
    
    /// 获取待签名交易
    pub async fn get_transaction_to_sign(&self, session_id: &str) -> Result<Transaction, MixingError> {
        let sessions = self.sessions.read().await;
        let session = sessions.get(session_id)
            .ok_or(MixingError::SessionNotFound)?;
        
        if session.status != CoinJoinStatus::Signing {
            return Err(MixingError::WrongStatus);
        }
        
        session.build_transaction()
    }
}
```

### 2.2 Mixcoin 协议（基于 Chaumian Blind Signatures）

#### 原理
使用盲签名技术，服务器签署用户输出地址而不了解地址内容，实现 "不可链接性"。

```
用户流程:
1. 生成临时密钥对
2. 盲化输出地址
3. 发送存款 + 盲化地址给服务器
4. 服务器返回盲签名
5. 用户解盲获得有效签名
6. 提交签名领取混币输出
```

#### 实现方案

```rust
// crates/swapcoin-mixer/src/mixcoin/mod.rs

use rsa::{RsaPrivateKey, RsaPublicKey, PaddingScheme};
use sha2::{Sha256, Digest};
use rand::rngs::OsRng;

/// Mixcoin 混币轮次
pub struct MixcoinRound {
    pub round_id: String,
    pub public_key: RsaPublicKey,
    private_key: RsaPrivateKey,
    pub deposits: HashMap<String, MixcoinDeposit>, // blinded_hash -> deposit
    pub status: MixcoinStatus,
    pub start_time: u64,
    pub end_time: u64,
}

pub struct MixcoinDeposit {
    pub tx_hash: String,
    pub amount: Amount,
    pub blinded_output: Vec<u8>,    // 盲化后的输出地址
    pub signature: Option<Vec<u8>>, // 盲签名
}

pub struct MixcoinOutput {
    pub output_address: String,
    pub signature: Vec<u8>,         // 解盲后的签名
}

#[derive(Debug, Clone)]
pub enum MixcoinStatus {
    AcceptingDeposits,
    Signing,
    Distribution,
    Completed,
}

impl MixcoinRound {
    pub fn new(duration_secs: u64) -> Result<Self, MixingError> {
        // 生成 RSA 密钥对
        let mut rng = OsRng;
        let private_key = RsaPrivateKey::new(&mut rng, 2048)
            .map_err(|_| MixingError::KeyGenerationFailed)?;
        let public_key = RsaPublicKey::from(&private_key);
        
        Ok(Self {
            round_id: generate_round_id(),
            public_key,
            private_key,
            deposits: HashMap::new(),
            status: MixcoinStatus::AcceptingDeposits,
            start_time: current_timestamp(),
            end_time: current_timestamp() + duration_secs,
        })
    }
    
    /// 获取公钥供用户盲化地址
    pub fn get_public_key(&self) -> &RsaPublicKey {
        &self.public_key
    }
    
    /// 确认存款并返回盲签名
    pub fn confirm_deposit(
        &mut self,
        tx_hash: &str,
        blinded_output: &[u8],
    ) -> Result<Vec<u8>, MixingError> {
        if self.status != MixcoinStatus::AcceptingDeposits {
            return Err(MixingError::RoundClosed);
        }
        
        // 验证交易确认数
        // ...
        
        // 创建盲签名
        let padding = PaddingScheme::new_pkcs1v15_sign(None);
        let signature = self.private_key.sign(padding, blinded_output)
            .map_err(|_| MixingError::SigningFailed)?;
        
        // 存储
        let deposit = MixcoinDeposit {
            tx_hash: tx_hash.to_string(),
            amount: Amount::from_btc(1.0).unwrap(), // 固定面额
            blinded_output: blinded_output.to_vec(),
            signature: Some(signature.clone()),
        };
        
        let hash = hex::encode(Sha256::digest(blinded_output));
        self.deposits.insert(hash, deposit);
        
        Ok(signature)
    }
    
    /// 验证输出签名
    pub fn verify_output(&self, output: &MixcoinOutput) -> Result<bool, MixingError> {
        let padding = PaddingScheme::new_pkcs1v15_sign(None);
        
        // 验证签名
        self.public_key.verify(padding, output.output_address.as_bytes(), &output.signature)
            .map(|_| true)
            .map_err(|_| MixingError::InvalidSignature)
    }
}

/// Mixcoin 客户端（用户侧）
pub struct MixcoinClient;

impl MixcoinClient {
    /// 盲化输出地址
    pub fn blind_output(
        output_address: &str,
        public_key: &RsaPublicKey,
    ) -> Result<(Vec<u8>, BlindingFactor), MixingError> {
        let mut rng = OsRng;
        
        // 生成盲因子
        let blinding_factor = generate_blinding_factor(&mut rng, public_key);
        
        // 盲化地址
        let blinded = blind_message(output_address.as_bytes(), &blinding_factor, public_key);
        
        Ok((blinded, blinding_factor))
    }
    
    /// 解盲签名
    pub fn unblind_signature(
        blinded_signature: &[u8],
        blinding_factor: &BlindingFactor,
        public_key: &RsaPublicKey,
    ) -> Result<Vec<u8>, MixingError> {
        unblind(blinded_signature, blinding_factor, public_key)
    }
}
```

### 2.3 CoinParty 协议（去中心化多方计算）

#### 原理
使用安全多方计算（SMPC），多个混币服务器共同执行混币，单个服务器无法窃取资金或破坏隐私。

```
架构:
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Server 1   │────│  Server 2   │────│  Server 3   │
│  (Leader)   │     │  (Party)    │     │  (Party)    │
└──────┬──────┘     └─────────────┘     └─────────────┘
       │
       ▼
   用户交互
```

#### 实现方案

```rust
// crates/swapcoin-mixer/src/coinparty/mod.rs

use threshold_crypto::{SecretKeyShare, PublicKeySet, SignatureShare};
use mpz_core::{ChaCha20Rng, Block};

/// CoinParty 混币服务器
pub struct CoinPartyServer {
    pub server_id: u16,
    pub threshold: usize,           // 门限值 (如 2/3)
    pub key_share: SecretKeyShare,  // 门限签名密钥分片
    pub public_key_set: PublicKeySet,
    pub peers: Vec<PeerConnection>, // 其他服务器连接
}

/// 混币输入（份额形式）
pub struct CoinPartyInput {
    pub input_id: String,
    pub encrypted_amount: Vec<u8>,  // 同态加密金额
    pub commitment: [u8; 32],       // 金额承诺
    pub range_proof: Vec<u8>,       // 范围证明（证明金额>0）
}

/// 混币输出（份额形式）
pub struct CoinPartyOutput {
    pub output_id: String,
    pub encrypted_amount: Vec<u8>,
    pub destination: String,
}

impl CoinPartyServer {
    /// 混币协议主流程
    pub async fn run_mixing_protocol(
        &mut self,
        inputs: Vec<CoinPartyInput>,
        outputs: Vec<CoinPartyOutput>,
    ) -> Result<Transaction, MixingError> {
        // Phase 1: 输入验证（所有服务器共同验证）
        self.verify_inputs(&inputs).await?;
        
        // Phase 2: 混币计算（SMPC）
        let mixed_outputs = self.shuffle_outputs(&outputs).await?;
        
        // Phase 3: 构建交易
        let unsigned_tx = self.build_transaction(&inputs, &mixed_outputs)?;
        
        // Phase 4: 门限签名
        let signature = self.threshold_sign(&unsigned_tx).await?;
        
        // Phase 5: 广播交易
        let tx = self.apply_signature(unsigned_tx, signature)?;
        self.broadcast_transaction(&tx).await?;
        
        Ok(tx)
    }
    
    /// 输入验证（使用范围证明验证金额有效性）
    async fn verify_inputs(&self, inputs: &[CoinPartyInput]) -> Result<(), MixingError> {
        for input in inputs {
            // 验证范围证明
            if !verify_range_proof(&input.range_proof, &input.commitment) {
                return Err(MixingError::InvalidRangeProof);
            }
            
            // 多方验证输入已确认
            let confirmations = self.query_confirmations(&input.input_id).await?;
            if confirmations < MIN_CONFIRMATIONS {
                return Err(MixingError::InsufficientConfirmations);
            }
        }
        
        Ok(())
    }
    
    /// 混币洗牌（使用安全洗牌协议）
    async fn shuffle_outputs(
        &self,
        outputs: &[CoinPartyOutput],
    ) -> Result<Vec<CoinPartyOutput>, MixingError> {
        // 每个服务器对输出进行加密洗牌
        let mut shuffled = outputs.to_vec();
        
        // 使用 Fisher-Yates 洗牌的安全多方计算版本
        for i in (1..shuffled.len()).rev() {
            // 生成随机置换索引（多方共同生成，确保公平性）
            let j = self.generate_random_index(i + 1).await?;
            shuffled.swap(i, j);
        }
        
        Ok(shuffled)
    }
    
    /// 门限签名
    async fn threshold_sign(&self, tx: &Transaction) -> Result<Vec<u8>, MixingError> {
        let tx_hash = tx.txid().as_hash();
        
        // 生成签名份额
        let signature_share = self.key_share.sign(tx_hash);
        
        // 收集其他服务器的签名份额
        let mut shares = vec![signature_share];
        for peer in &self.peers {
            let share = peer.request_signature_share(tx_hash).await?;
            shares.push(share);
        }
        
        // 组合签名
        let signature = self.public_key_set.combine_signatures(&shares)
            .map_err(|_| MixingError::SignatureCombinationFailed)?;
        
        Ok(signature.to_bytes())
    }
}

/// CoinParty 客户端
pub struct CoinPartyClient {
    servers: Vec<ServerEndpoint>,
}

impl CoinPartyClient {
    /// 提交混币请求
    pub async fn submit_mixing_request(
        &self,
        input: CoinPartyInput,
        outputs: Vec<CoinPartyOutput>,
    ) -> Result<String, MixingError> {
        // 加密输入金额
        let encrypted_input = self.encrypt_input(&input);
        
        // 生成范围证明
        let range_proof = generate_range_proof(input.amount);
        
        // 提交给所有服务器
        for server in &self.servers {
            server.submit(&encrypted_input, &outputs).await?;
        }
        
        // 等待混币完成
        let txid = self.wait_for_completion().await?;
        
        Ok(txid)
    }
}
```

---

## 三、混币服务架构

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           SwapCoin Mixer Service                                 │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                       API Layer (REST/WebSocket)                         │   │
│  │  POST /mixing/sessions          - 创建混币会话                          │   │
│  │  POST /mixing/deposit           - 提交存款                              │   │
│  │  GET  /mixing/status/:id        - 查询状态                              │   │
│  │  POST /mixing/confirm           - 确认混币完成                          │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                      Protocol Router                                     │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │   │
│  │  │   CoinJoin   │  │   Mixcoin    │  │   CoinParty  │                  │   │
│  │  │   Handler    │  │   Handler    │  │   Handler    │                  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘                  │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                      Core Services                                       │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │   │
│  │  │   UTXO       │  │   Blinding   │  │   SMPC       │  │   Anonymity  │ │   │
│  │  │   Manager    │  │   Service    │  │   Engine     │  │   Analyzer   │ │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘ │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                      Blockchain Interface                                │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │   │
│  │  │   Bitcoin    │  │   Ethereum   │  │   Monero     │                  │   │
│  │  │   Client     │  │   Client     │  │   Client     │                  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘                  │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 四、与 Swap 服务的集成

### 4.1 混合交换流程

```
用户输入: 1 ETH → BTC (增强隐私)

步骤:
1. 用户存入 1 ETH 到平台地址
2. 平台将 1 ETH 发送到混币池 (CoinJoin/Tornado Cash)
3. 等待混币完成 (获得无关联的 ETH)
4. 平台使用混币后的 ETH 兑换 BTC
5. BTC 再次通过混币服务 (可选)
6. 发送混币后的 BTC 到用户地址

优势:
- 打破存款和取款之间的链上关联
- 第三方无法追踪资金流向
```

### 4.2 API 设计

```rust
// 扩展 Swap 订单结构
pub struct PrivacySwapOrder {
    pub base_order: Order,
    pub privacy_level: PrivacyLevel,
    pub mixing_tx_hash: Option<String>,
    pub mixed_from_address: Option<String>,
    pub mixing_confirmations: u32,
}

pub enum PrivacyLevel {
    Standard,       // 标准交换（无混币）
    Enhanced,       // 单向混币（仅输入）
    Maximum,        // 双向混币（输入+输出）
}

/// 创建隐私交换订单
pub async fn create_privacy_swap(
    &self,
    req: CreatePrivacySwapRequest,
) -> Result<PrivacySwapOrder, MixingError> {
    // 1. 创建基础订单
    let base_order = self.create_base_order(&req).await?;
    
    // 2. 根据隐私级别选择混币方案
    let mixing_strategy = match req.privacy_level {
        PrivacyLevel::Standard => None,
        PrivacyLevel::Enhanced => Some(MixingStrategy::SingleCoinJoin),
        PrivacyLevel::Maximum => Some(MixingStrategy::DoubleMixing),
    };
    
    // 3. 如果需要混币，创建混币会话
    if let Some(strategy) = mixing_strategy {
        let mixing_session = self.mixer.create_session(strategy).await?;
        
        // 4. 更新订单状态，等待混币确认
        self.wait_for_mixing(&mixing_session).await?;
    }
    
    // 5. 执行交换
    let order = self.execute_swap(base_order).await?;
    
    Ok(order)
}
```

---

## 五、隐私和安全考虑

### 5.1 匿名性分析

```
匿名集大小 (Anonymity Set):
- CoinJoin: N (参与混币的用户数)
- Mixcoin: N (同轮次用户数)
- CoinParty: N × M (N用户 × M服务器)

推荐配置:
- 最低匿名集: 5
- 推荐匿名集: 20+
- 高隐私: 100+
```

### 5.2 时间分析防护

```rust
/// 随机延迟发送，防止时间关联分析
pub async fn send_with_random_delay(
    &self,
    tx: Transaction,
    min_delay: Duration,
    max_delay: Duration,
) -> Result<(), MixingError> {
    let delay = random_duration(min_delay, max_delay);
    sleep(delay).await;
    
    self.broadcast_transaction(tx).await
}
```

### 5.3 金额匿名化

```rust
/// 使用标准面额，防止金额关联
pub const STANDARD_DENOMINATIONS: [Amount; 5] = [
    Amount::from_btc(0.01).unwrap(),
    Amount::from_btc(0.1).unwrap(),
    Amount::from_btc(1.0).unwrap(),
    Amount::from_btc(10.0).unwrap(),
    Amount::from_btc(100.0).unwrap(),
];

/// 将金额拆分为标准面额
pub fn split_to_denominations(amount: Amount) -> Vec<Amount> {
    // 实现金额拆分逻辑
}
```

### 5.4 禁止日志政策

```rust
/// 混币服务不存储敏感日志
pub struct NoLogPolicy;

impl NoLogPolicy {
    /// 只记录必要的交易哈希，不记录地址关联
    pub fn log_minimal(event: &str, tx_hash: &str) {
        log::info!("Mixing event: {}, tx: {}", event, tx_hash);
        // 不记录：用户身份、输入输出地址关联、金额
    }
}
```

---

## 六、费用模型

| 协议 | 服务费 | 网络费 | 备注 |
|------|--------|--------|------|
| CoinJoin | 0.1% | 分摊 | 按参与人数分摊矿工费 |
| Mixcoin | 0.5% | 固定 | 服务器运营费用 |
| CoinParty | 1.0% | 分摊 | 多方服务器成本 |

---

## 七、实现建议

### 优先级
1. **第一阶段**: CoinJoin（比特币生态成熟）
2. **第二阶段**: Mixcoin（中等复杂度）
3. **第三阶段**: CoinParty（最高隐私，最复杂）

### 依赖库

```toml
[dependencies]
# 比特币
bitcoin = "0.31"
bitcoincore-rpc = "0.18"

# 盲签名
rsa = "0.9"
blind_rsa_signatures = "0.15"

# 门限签名
treshold_crypto = "0.4"

# 零知识证明
bellman = "0.14"

# 同态加密
paillier = "0.4"
```
