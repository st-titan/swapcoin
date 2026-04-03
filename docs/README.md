# SwapCoin - 去中心化加密货币交换平台

## 项目概述

SwapCoin 是一个非托管式去中心化加密货币交换平台，支持 1500+ 加密货币的即时兑换，无需注册和 KYC。平台提供 Web、移动端和 AI 智能体三种交互方式。

## 核心功能

### 1. 即时交换
- 支持 1500+ 加密货币
- 跨链交换 (ETH, BSC, Polygon, Solana, Bitcoin)
- 浮动/固定汇率选择
- 平均完成时间 < 5 分钟

### 2. 隐私保护混币
- **Tornado Cash** 集成 (EVM 链零知识混币)
- **CoinJoin** 支持 (比特币去中心化混币)
- **CoinParty** 多方计算混币
- 三种隐私级别：Standard / Enhanced / Maximum
- 匿名集大小可达 500+

### 3. 无需注册
- 匿名交易
- 无需 KYC
- 钱包直连

### 4. AI 智能体集成
- OpenClaw 支持
- ZeroClaw 支持
- 自然语言交互
- MCP 协议兼容

## 技术架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        前端层                                    │
│   Next.js 14 (Web)  +  Expo (Mobile)                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API 网关 (Kong)                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   微服务层 (Rust + Axum)                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │   API    │ │ Pricing  │ │  Wallet  │ │Blockchain│           │
│  │ Service  │ │ Service  │ │ Service  │ │ Service  │           │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘           │
│  ┌──────────┐                                                   │
│  │   MCP    │  ← AI 智能体接口                                  │
│  │ Service  │                                                   │
│  └──────────┘                                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     数据层                                       │
│   PostgreSQL  +  Redis  +  ClickHouse  +  Kafka                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   区块链网络                                     │
│   Ethereum  BSC  Polygon  Solana  Bitcoin  +  Cross-chain       │
└─────────────────────────────────────────────────────────────────┘
```

## 快速开始

### 环境要求
- Rust 1.75+ (后端)
- Node.js 20+ (前端/移动端)
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose
- Xcode (iOS 开发)
- Android Studio (Android 开发)

### 后端开发

```bash
# 1. 克隆项目
git clone https://github.com/your-org/swapcoin.git
cd swapcoin

# 2. 启动基础设施
make infra-up

# 3. 运行数据库迁移
cd backend
cargo sqlx migrate run

# 4. 启动后端服务
make dev
```

### Web 前端开发

```bash
cd frontend
pnpm install
pnpm dev
```

### 移动端开发 (iOS/Android)

```bash
cd mobile
npm install

# iOS
npm run ios

# Android
npm run android
```

### 构建移动端 App

```bash
# iOS (TestFlight/AdHoc)
npx eas build --platform ios --profile production

# Android (APK/AAB)
npx eas build --platform android --profile production
```

### 部署到生产

```bash
# Kubernetes 部署
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/redis.yaml
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml
```

## AI 智能体使用

### OpenClaw 配置

```json
{
  "mcpServers": {
    "swapcoin": {
      "command": "/usr/local/bin/swapcoin-mcp",
      "env": {
        "SWAPCOIN_API_KEY": "your-api-key"
      }
    }
  }
}
```

### 对话示例

```
用户: 把 1 个 ETH 换成 BTC
AI: 当前汇率: 1 ETH = 0.042 BTC
    您将收到: 0.042 BTC
    确认执行吗?

用户: 确认
AI: 订单已创建!
    订单号: SWP-ABC123
    请将 1 ETH 发送到: 0x1234...
    预计 5 分钟内完成
```

## 项目文档

### 架构设计
- [01-需求分析](01-requirements-analysis.md) - 竞品分析和功能需求
- [02-技术栈](02-technology-stack.md) - 详细技术选型
- [03-系统架构](03-system-architecture.md) - 架构设计
- [ARCHITECTURE](ARCHITECTURE.md) - 完整架构图
- [Mermaid 图表](mermaid-diagrams.md) - 可渲染架构图

### 功能设计
- [04-AI接口](04-ai-agent-interface.md) - 智能体集成设计
- [05-后端实现](05-backend-summary.md) - Rust 后端要点
- [07-混币服务](07-mixing-service.md) - 三种混币协议实现
- [08-混币集成](08-mixing-integration.md) - 混币与交换集成

### 移动端
- [Mobile README](../mobile/README.md) - 移动端开发指南
- [Mobile FEATURES](../mobile/FEATURES.md) - 移动端功能清单

## 安全

- 非托管架构，用户始终控制资金
- HSM 密钥管理
- 多重签名支持
- 智能合约审计
- 24/7 安全监控

## License

MIT
