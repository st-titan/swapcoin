# SwapCoin 混币服务 - 快速指南

## 概述

SwapCoin 现在集成了三种主流混币协议，为用户提供不同级别的隐私保护：

| 协议 | 适用链 | 隐私级别 | 典型时间 | 费用 |
|------|--------|----------|----------|------|
| **Tornado Cash** | EVM 链 (ETH/BSC/Polygon) | ⭐⭐⭐⭐⭐ | 10-30 min | 0.1% |
| **CoinJoin** | Bitcoin | ⭐⭐⭐⭐ | 10-60 min | 矿工费分摊 |
| **CoinParty** | 多链 | ⭐⭐⭐⭐⭐ | 30-120 min | 1%+ |
| **Internal Pool** | 任意 | ⭐⭐⭐ | 5-15 min | 0.5% |

## 三种隐私级别

### 🔓 Standard（标准）
- 无混币，普通交换
- 费用: 0.5%
- 时间: ~5 分钟
- 适用: 普通用户，不在意链上追踪

### 🔒 Enhanced（增强）
- 输入混币（存款后先混币，再交换）
- 费用: 0.5% + 0.1%
- 时间: 15-30 分钟
- 匿名集: 10-100
- 适用: 需要基本隐私保护的用户

### 🛡️ Maximum（最大）
- 双向混币（输入+输出都混币）
- 时间延迟（随机 10-60 分钟）
- 金额标准化
- 费用: 0.5% + 1.0%
- 时间: 30-120 分钟
- 匿名集: 50-500
- 适用: 高隐私需求用户

## 快速开始

### 1. 使用 Web 界面

```
1. 访问 SwapCoin 网站
2. 选择币种和金额
3. 勾选 "Enable Privacy Protection"
4. 选择隐私级别:
   - Standard
   - Enhanced (推荐)
   - Maximum
5. 点击 "Swap"
6. 按照指示完成存款
7. 等待混币完成
```

### 2. 使用 API

```bash
# 创建隐私交换订单
curl -X POST https://api.swapcoin.io/v1/privacy-swaps \
  -H "Content-Type: application/json" \
  -d '{
    "from": "ETH",
    "to": "BTC", 
    "amount": "5",
    "recipient": "bc1q...",
    "privacy": {
      "level": "enhanced",
      "min_anonymity_set": 20
    }
  }'

# 查询状态
curl https://api.swapcoin.io/v1/privacy-swaps/PRIV-ABC123/status
```

### 3. 使用 AI 智能体

```
用户: "用 Enhanced 隐私级别把 1 ETH 换成 BTC"

AI: "我将为您创建一个增强隐私的交换订单。
     这将使用 Tornado Cash 混币协议，预计匿名集大小 20+。
     费用: 0.6% (包含 0.1% 混币费)
     预计时间: 15-30 分钟
     
     确认执行吗？"

用户: "确认"

AI: "订单已创建！
     订单号: PRIV-XYZ789
     请将 1 ETH 发送到: 0x...
     混币将在存款确认后自动开始。"
```

## 技术实现

### 混币服务架构

```
swapcoin-mixer/
├── src/
│   ├── main.rs              # 服务入口
│   ├── service.rs           # 核心服务
│   ├── protocols/           # 协议实现
│   │   ├── mod.rs
│   │   ├── tornado.rs       # Tornado Cash
│   │   ├── coinjoin.rs      # CoinJoin
│   │   ├── coinparty.rs     # CoinParty
│   │   └── internal.rs      # Internal Pool
│   ├── circuits/            # ZK 电路 (Tornado)
│   ├── smpc/                # 多方计算 (CoinParty)
│   └── privacy/             # 隐私工具
│       ├── analyzer.rs      # 匿名性分析
│       ├── timing.rs        # 时间随机化
│       └── amounts.rs       # 金额标准化
└── Cargo.toml
```

### 关键依赖

```toml
[dependencies]
# 比特币
bitcoin = "0.31"

# 以太坊
ethers = "2.0"

# 零知识证明
bellman = "0.14"
ff = "0.13"
poseidon-rs = "0.1"

# 门限签名
treshold-crypto = "0.4"

# 盲签名
rsa = "0.9"
blind-rsa-signatures = "0.15"

# 工具
rand = "0.8"
sha2 = "0.10"
```

## 隐私建议

### 1. 金额选择

使用标准面额增加匿名性：

```rust
const STANDARD_DENOMINATIONS: [f64; 5] = [
    0.01,   // 0.01 ETH/BTC
    0.1,    // 0.1 ETH/BTC  
    1.0,    // 1 ETH/BTC
    10.0,   // 10 ETH/BTC
    100.0,  // 100 ETH/BTC
];
```

### 2. 时间延迟

避免立即取款，增加时间模糊性：

```rust
// 随机延迟 10-60 分钟
let delay = random_range(Duration::from_mins(10), Duration::from_mins(60));
sleep(delay).await;
```

### 3. 网络隔离

使用不同的网络访问混币服务：
- Tor 浏览器
- VPN
- 不同的 IP 地址

## 安全配置

### 环境变量

```bash
# .env.mixing
MIXING_ENABLED=true
DEFAULT_ANONYMITY_SET=10
MAX_MIXING_AMOUNT=100  # ETH/BTC

# Tornado Cash
TORNADO_CONTRACT_ETH=0x910Cbd523D972eb0a6f4cE4613aD8dd9641fC557
TORNADO_CONTRACT_BSC=0x..."

# CoinJoin
COINJOIN_MIN_PARTICIPANTS=5
COINJOIN_TIMEOUT=3600  # seconds

# CoinParty
COINPARTY_THRESHOLD=2  # 2/3 门限
COINPARTY_SERVERS=server1,server2,server3
```

### Docker 部署

```yaml
version: '3.8'

services:
  mixer:
    image: swapcoin/mixer:latest
    environment:
      - RUST_LOG=info
      - MIXING_MODE=production
    volumes:
      - ./secrets:/secrets:ro
    ports:
      - "3005:3005"
    
  # 可选: Tornado relayer
  tornado-relayer:
    image: tornadocash/relayer:latest
    profiles:
      - tornado
```

## 监控

### Grafana 仪表板

```yaml
# 关键指标
- mixing_success_rate: 混币成功率
- average_anonymity_set: 平均匿名集
- mixing_duration: 混币耗时分布
- protocol_distribution: 协议使用分布
```

### 告警规则

```yaml
# 匿名集太小
- alert: LowAnonymitySet
  expr: avg_anonymity_set < 5
  for: 5m
  
# 混币失败率高
- alert: HighMixingFailure
  expr: mixing_failure_rate > 0.1
  for: 10m
```

## FAQ

### Q: 混币后资金会丢失吗？
A: 不会。混币只是将资金与其他用户的资金混合，所有权不变。

### Q: 混币是非法的吗？
A: 混币本身是合法的隐私保护技术。但请遵守当地法律法规。

### Q: 为什么混币需要时间？
A: 需要等待足够多的参与者加入，才能达到目标匿名集大小。

### Q: 可以取消混币吗？
A: 存款前可以取消。存款后，混币过程不可逆。

### Q: 混币失败怎么办？
A: 资金会自动退回到原地址或找零地址。

## 开发计划

- [x] Tornado Cash 集成
- [x] CoinJoin 实现
- [ ] CoinParty 多方计算优化
- [ ] Railgun 集成
- [ ] Aztec Connect 支持
- [ ] 跨链混币（通过桥接）

## 参考资源

- [Tornado Cash 白皮书](https://tornado.cash/audits/TornadoCash_whitepaper.pdf)
- [CoinJoin 原始论文](https://bitcointalk.org/index.php?topic=279249.0)
- [zk-SNARKs 介绍](https://z.cash/technology/zksnarks/)
- [阈值签名方案](https://github.com/poanetwork/threshold_crypto)
