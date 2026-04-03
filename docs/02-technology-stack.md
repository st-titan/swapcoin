# SwapCoin 技术栈选型建议

## 一、整体架构概览

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              前端层 (Frontend)                               │
├─────────────────────────────────────────────────────────────────────────────┤
│  Web App (Next.js 14)  │  Mobile App (React Native/Expo)  │  Admin Dashboard │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API 网关层 (API Gateway)                           │
├─────────────────────────────────────────────────────────────────────────────┤
│  Kong / Traefik  │  Rate Limiting  │  Auth  │  Load Balancer  │  WAF        │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          后端服务层 (Backend Services)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  交易服务    │  │  价格服务    │  │  钱包服务    │  │  通知服务    │    │
│  │  (Rust)      │  │  (Rust)      │  │  (Rust)      │  │  (Rust/Go)   │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  用户服务    │  │  Analytics   │  │  Affiliate   │  │  AI Agent    │    │
│  │  (Rust)      │  │  (Rust)      │  │  (Rust)      │  │  Interface   │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          数据层 (Data Layer)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│  PostgreSQL  │  Redis  │  ClickHouse  │  IPFS  │  Elasticsearch              │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        区块链交互层 (Blockchain Layer)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│  EVM Chains  │  Solana  │  Bitcoin  │  Cross-chain Bridges  │  Indexers    │
│  (ethers-rs) │ (solana- │ (bitcoin- │ (LayerZero, Wormhole) │ (The Graph)  │
│              │  client) │  rs)      │                       │              │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      AI 智能体层 (AI Agent Layer)                            │
├─────────────────────────────────────────────────────────────────────────────┤
│  OpenClaw Interface  │  ZeroClaw Interface  │  MCP Protocol  │  Webhooks    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 二、各层技术选型详解

### 1. 前端技术栈

#### Web 应用
| 技术 | 选型 | 理由 |
|------|------|------|
| 框架 | **Next.js 14** (App Router) | SSR/SSG 支持、性能优化、SEO 友好 |
| 语言 | TypeScript | 类型安全、开发体验好 |
| 样式 | Tailwind CSS + shadcn/ui | 原子化 CSS、组件库丰富 |
| 状态管理 | Zustand + TanStack Query | 轻量级、服务端状态管理 |
| 钱包连接 | RainbowKit + wagmi | 多钱包支持、连接体验好 |
| 图表 | TradingView Charting Library | 专业级交易图表 |
| 构建 | Turbopack | 快速构建 |

#### 移动端应用
| 技术 | 选型 | 理由 |
|------|------|------|
| 框架 | **Expo (React Native)** | 跨平台、热更新、生态成熟 |
| 语言 | TypeScript | 与 Web 端统一 |
| 导航 | Expo Router | 文件系统路由 |
| 钱包 | WalletConnect v2 | 标准钱包连接协议 |
| 推送 | Expo Notifications | 统一推送服务 |
| 二维码 | expo-camera | 内置扫码功能 |

---

### 2. 后端技术栈（Rust 为主）

#### 核心交易服务 (Rust)
```rust
// 主要依赖
[dependencies]
// Web 框架
axum = "0.7"           // 高性能异步 Web 框架
tokio = "1.35"         // 异步运行时

// 区块链交互
ethers = { version = "2.0", features = ["ws", "rustls"] }
solana-client = "1.17"
bitcoin = "0.31"

// 数据存储
sqlx = { version = "0.7", features = ["postgres", "runtime-tokio"] }
redis = { version = "0.24", features = ["tokio-comp"] }

// 序列化/通信
serde = { version = "1.0", features = ["derive"] }
tonic = "0.11"         // gRPC
prost = "0.12"         // Protocol Buffers

// 工具
anyhow = "1.0"         // 错误处理
tracing = "0.1"        // 日志/追踪
config = "0.14"        // 配置管理
dashmap = "5.5"        // 并发 HashMap
```

#### 各微服务职责

| 服务 | 技术 | 职责 |
|------|------|------|
| **swap-service** | Rust + Axum | 交易订单生命周期管理、状态机 |
| **pricing-service** | Rust + Axum | 实时价格获取、汇率计算、价格预言机聚合 |
| **wallet-service** | Rust + Axum | 地址生成、交易构建、签名管理（HSM）|
| **notification-service** | Rust/Golang | WebSocket、邮件、推送通知 |
| **user-service** | Rust + Axum | 可选账户、交易历史、Affiliate |
| **analytics-service** | Rust + ClickHouse | 实时数据分析、报表 |
| **ai-agent-service** | Rust + MCP | 智能体接口、自然语言处理 |

---

### 3. 数据存储层

| 存储 | 用途 | 选型理由 |
|------|------|----------|
| **PostgreSQL** | 主数据库 | ACID、复杂查询、JSON 支持 |
| **Redis Cluster** | 缓存、会话、速率限制 | 高性能、Pub/Sub、分布式锁 |
| **ClickHouse** | 时序数据、分析 | 列式存储、极速聚合 |
| **IPFS** | 去中心化文件存储 | 交易证明、元数据 |
| **Elasticsearch** | 日志、搜索 | 全文检索、日志分析 |

---

### 4. 区块链交互层

| 组件 | 技术 | 说明 |
|------|------|------|
| EVM 交互 | ethers-rs | 完整的以太坊生态支持 |
| Solana 交互 | solana-client + anchor-lang | RPC 调用、交易构建 |
| Bitcoin 交互 | bitcoin-rs + electrum-client | UTXO 管理、交易广播 |
| 跨链桥 | LayerZero, Wormhole, Across | 消息传递、资产桥接 |
| 索引 | The Graph | 链上事件索引 |
| 预言机 | Chainlink, Pyth Network | 价格喂价 |

---

### 5. 基础设施

| 组件 | 选型 | 说明 |
|------|------|------|
| 容器编排 | **Kubernetes** | 服务编排、自动扩缩容 |
| 服务网格 | Istio / Linkerd | mTLS、流量管理、可观测性 |
| API 网关 | Kong / Traefik | 路由、认证、限流 |
| 消息队列 | Apache Kafka / NATS | 事件流、异步处理 |
| 监控 | Prometheus + Grafana | 指标收集、可视化 |
| 链路追踪 | Jaeger / Tempo | 分布式追踪 |
| 日志 | Loki + Grafana | 日志聚合 |
| CI/CD | GitHub Actions | 自动化构建部署 |

---

### 6. AI 智能体层

| 组件 | 技术 | 说明 |
|------|------|------|
| **MCP Protocol** | Model Context Protocol | 与 OpenClaw/ZeroClaw 通信的标准协议 |
| **Webhook Server** | Rust + Axum | 接收智能体指令 |
| **LLM Integration** | OpenAI API / Claude API | 自然语言理解、意图识别 |
| **Skill Registry** | 自定义 | 交易相关技能定义 |

---

## 三、安全性技术选型

| 领域 | 技术 | 说明 |
|------|------|------|
| 密钥管理 | **HashiCorp Vault** + AWS KMS | HSM 级别的密钥保护 |
| 签名服务 | **TSS (Threshold Signature Scheme)** | 多签、门限签名 |
| 安全审计 | Slither + Mythril | 智能合约审计 |
| 访问控制 | OAuth 2.0 + OIDC | 标准身份认证 |
| 通信安全 | mTLS | 服务间加密通信 |

---

## 四、开发工具链

| 工具 | 用途 |
|------|------|
| **Cargo** | Rust 包管理和构建 |
| **pnpm** | Node.js 包管理 |
| **Docker + Docker Compose** | 本地开发环境 |
| **tilt** | K8s 本地开发 |
| **foundry** | 智能合约开发测试 |
| **k9s** | Kubernetes 管理 |
