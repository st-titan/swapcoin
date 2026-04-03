# SwapCoin 后端实现要点

## 技术栈

- **框架**: Axum (Web), Tonic (gRPC)
- **数据库**: PostgreSQL + SQLx
- **缓存**: Redis
- **区块链**: ethers-rs (EVM), solana-client, bitcoin-rs
- **消息队列**: NATS / Kafka

## 核心服务

### 1. swapcoin-api (API 网关)
- REST API 端点
- WebSocket 实时推送
- 认证与限流

### 2. swapcoin-pricing (价格服务)
- 多源价格聚合 (1inch, 0x, Paraswap)
- 智能路由算法
- 价格缓存

### 3. swapcoin-wallet (钱包服务)
- HD 钱包地址生成
- 多链支持 (ETH, BTC, SOL)
- HSM 集成

### 4. swapcoin-blockchain (区块链监听)
- 多链事件监听
- 确认数管理
- 交易重试机制

### 5. swapcoin-mcp (AI 接口)
- MCP 协议实现
- 自然语言处理
- 安全风控

## 数据库表结构

```sql
-- 订单表
CREATE TABLE orders (
    id UUID PRIMARY KEY,
    order_id VARCHAR(32) UNIQUE,
    status VARCHAR(20),
    from_currency VARCHAR(20),
    to_currency VARCHAR(20),
    from_amount DECIMAL(36,18),
    to_amount DECIMAL(36,18),
    deposit_address VARCHAR(255),
    recipient_address VARCHAR(255),
    created_at TIMESTAMP,
    expires_at TIMESTAMP
);
```

## 部署

```bash
# Docker Compose
docker-compose up -d

# Kubernetes
kubectl apply -f k8s/
```
