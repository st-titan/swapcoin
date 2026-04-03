# SwapCoin 系统架构设计

## 一、系统整体架构图

```
                                    ┌─────────────────────┐
                                    │     用户终端         │
                                    │  Web / iOS / Android │
                                    └──────────┬──────────┘
                                               │ HTTPS/WSS
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                            CDN + WAF (CloudFlare)                            │
└──────────────────────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                           Load Balancer (HAProxy/nginx)                      │
└──────────────────────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                              API Gateway (Kong)                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ Rate Limit  │  │   Auth      │  │   CORS      │  │   Logging   │         │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘         │
└──────────────────────────────────────────────────────────────────────────────┘
                                               │
              ┌────────────────────────────────┼────────────────────────────────┐
              │                                │                                │
              ▼                                ▼                                ▼
┌──────────────────────┐        ┌──────────────────────┐        ┌──────────────┴───────┐
│   REST API (HTTP)    │        │    WebSocket API     │        │    gRPC (Internal)   │
│   Public Endpoints   │        │   Real-time Updates  │        │   Service Mesh       │
└──────────┬───────────┘        └──────────┬───────────┘        └──────────┬───────────┘
           │                               │                               │
           ▼                               ▼                               ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                           微服务集群 (Kubernetes)                                    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        核心交易服务 (swap-service)                           │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │ Order State  │  │  Swap Engine │  │   Refund     │  │   Monitor    │    │    │
│  │  │   Machine    │  │   Executor   │  │   Handler    │  │   Service    │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        价格服务 (pricing-service)                            │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │   Price      │  │    Route     │  │   Oracle     │  │   Cache      │    │    │
│  │  │   Fetcher    │  │   Optimizer  │  │  Aggregator  │  │   Manager    │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        钱包服务 (wallet-service)                             │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │   Address    │  │  Transaction │  │     HSM      │  │   Multi-sig  │    │    │
│  │  │   Generator  │  │   Builder    │  │   Client     │  │   Manager    │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        区块链监听服务 (blockchain-service)                   │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │    EVM       │  │    Solana    │  │   Bitcoin    │  │   Event      │    │    │
│  │  │   Listener   │  │   Listener   │  │   Listener   │  │   Parser     │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        AI 智能体服务 (ai-agent-service)                      │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │   MCP        │  │   Intent     │  │   Skill      │  │   Safety     │    │    │
│  │  │   Server     │  │   Parser     │  │   Executor   │  │   Guard      │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        其他支撑服务                                          │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │   Notification│  │    User      │  │  Analytics   │  │   Affiliate  │    │    │
│  │  │   Service    │  │   Service    │  │   Service    │  │   Service    │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
│                                                                                       │
└──────────────────────────────────────────────────────────────────────────────────────┘
           │                               │                               │
           ▼                               ▼                               ▼
┌──────────────────────┐        ┌──────────────────────┐        ┌──────────────────────┐
│     PostgreSQL       │        │       Redis          │        │    ClickHouse        │
│   (主数据库集群)      │        │    (缓存集群)         │        │   (分析数据库)        │
│  ┌────────────────┐  │        │  ┌────────────────┐  │        │  ┌────────────────┐  │
│  │ Primary Node   │  │        │  │ Master Node    │  │        │  │ Shard 1        │  │
│  │ Replica Node   │  │        │  │ Replica Node   │  │        │  │ Shard 2        │  │
│  │ Replica Node   │  │        │  │ Replica Node   │  │        │  │ Shard 3        │  │
│  └────────────────┘  │        │  └────────────────┘  │        │  └────────────────┘  │
└──────────────────────┘        └──────────────────────┘        └──────────────────────┘
           │                               │                               │
           └───────────────────────────────┼───────────────────────────────┘
                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                           消息队列 (Apache Kafka)                                    │
│  Topics: orders, prices, transactions, notifications, blockchain-events              │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                           区块链网络                                                 │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐   │
│  │  Ethereum  │  │   BSC      │  │  Polygon   │  │   Solana   │  │   Bitcoin  │   │
│  │  (1inch)   │  │(PancakeSwap│  │  (QuickSwap│  │  (Jupiter) │  │  (Native)  │   │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘  └────────────┘   │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐    │
│  │                        跨链基础设施                                          │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │    │
│  │  │  LayerZero   │  │   Wormhole   │  │   Across     │  │   Stargate   │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 二、核心数据流

### 1. 交易订单生命周期

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   CREATED   │───▶│   PENDING   │───▶│  DEPOSIT    │───▶│   SWAPPING  │───▶│  COMPLETED  │
│             │    │   PAYMENT   │    │ CONFIRMED   │    │             │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       │                  │                  │                  │                  │
       │                  │                  │                  │                  │
       ▼                  ▼                  ▼                  ▼                  ▼
  用户提交订单       生成存款地址        监听区块链        执行兑换交易        发送给用户
  获取实时报价       等待用户存款        确认交易           跨链桥/DEX          更新状态
```

### 2. 价格发现流程

```
┌─────────────┐         ┌─────────────────────┐         ┌─────────────────────┐
│   Client    │────────▶│   Pricing Service   │────────▶│   Price Aggregator  │
│             │         │                     │         │                     │
└─────────────┘         └─────────────────────┘         └──────────┬──────────┘
                                                                   │
                              ┌────────────────────────────────────┼────────────────────────────────────┐
                              │                                    │                                    │
                              ▼                                    ▼                                    ▼
                       ┌─────────────┐                      ┌─────────────┐                      ┌─────────────┐
                       │   1inch API │                      │   0x API    │                      │   Paraswap  │
                       │             │                      │             │                      │             │
                       └─────────────┘                      └─────────────┘                      └─────────────┘
                              │                                    │                                    │
                              └────────────────────────────────────┼────────────────────────────────────┘
                                                                   │
                                                                   ▼
                                                       ┌─────────────────────┐
                                                       │   Route Optimizer   │
                                                       │   (最优路径计算)     │
                                                       └─────────────────────┘
```

---

## 三、数据库设计（核心表）

```sql
-- 订单表
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id VARCHAR(32) UNIQUE NOT NULL,  -- 对外订单号
    
    -- 交易对信息
    from_currency VARCHAR(20) NOT NULL,     -- 源币种 BTC
    from_network VARCHAR(20) NOT NULL,      -- 源网络 Bitcoin
    to_currency VARCHAR(20) NOT NULL,       -- 目标币种 ETH
    to_network VARCHAR(20) NOT NULL,        -- 目标网络 Ethereum
    
    -- 金额信息
    from_amount DECIMAL(36, 18) NOT NULL,   -- 用户发送金额
    to_amount DECIMAL(36, 18),              -- 预计到账金额
    exchange_rate DECIMAL(36, 18),          -- 成交汇率
    service_fee DECIMAL(36, 18),            -- 服务费
    network_fee DECIMAL(36, 18),            -- 网络费
    
    -- 地址信息
    deposit_address VARCHAR(255) NOT NULL,  -- 平台存款地址
    recipient_address VARCHAR(255) NOT NULL,-- 用户接收地址
    refund_address VARCHAR(255),            -- 退款地址
    
    -- 状态
    status VARCHAR(20) NOT NULL DEFAULT 'CREATED', -- CREATED, PENDING_PAYMENT, DEPOSIT_CONFIRMED, SWAPPING, SENDING, COMPLETED, EXPIRED, REFUNDED
    
    -- 区块链交易信息
    deposit_tx_hash VARCHAR(100),
    deposit_confirmations INT DEFAULT 0,
    payout_tx_hash VARCHAR(100),
    payout_confirmations INT DEFAULT 0,
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,    -- 订单过期时间
    deposit_detected_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- 关联
    user_id UUID REFERENCES users(id),
    affiliate_code VARCHAR(20),
    
    -- 元数据
    metadata JSONB,
    ip_address INET,
    user_agent TEXT
);

-- 价格缓存表
CREATE TABLE price_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_currency VARCHAR(20) NOT NULL,
    to_currency VARCHAR(20) NOT NULL,
    from_network VARCHAR(20) NOT NULL,
    to_network VARCHAR(20) NOT NULL,
    
    rate DECIMAL(36, 18) NOT NULL,
    inverse_rate DECIMAL(36, 18) NOT NULL,
    
    min_amount DECIMAL(36, 18),
    max_amount DECIMAL(36, 18),
    
    provider VARCHAR(50) NOT NULL,          -- 价格来源 1inch/0x/Paraswap
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(from_currency, to_currency, from_network, to_network, provider)
);

-- 区块链监听记录表
CREATE TABLE blockchain_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    network VARCHAR(20) NOT NULL,
    tx_hash VARCHAR(100) NOT NULL,
    block_number BIGINT NOT NULL,
    block_hash VARCHAR(100) NOT NULL,
    
    from_address VARCHAR(255),
    to_address VARCHAR(255),
    amount DECIMAL(36, 18),
    token_address VARCHAR(255),
    
    event_type VARCHAR(20) NOT NULL,        -- DEPOSIT, PAYOUT, REFUND
    order_id UUID REFERENCES orders(id),
    
    processed BOOLEAN DEFAULT FALSE,
    processed_at TIMESTAMP WITH TIME ZONE,
    
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(network, tx_hash)
);

-- 用户表（可选注册）
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(255) UNIQUE,     -- 钱包地址登录
    email VARCHAR(255) UNIQUE,
    
    affiliate_code VARCHAR(20) UNIQUE,      -- 推荐码
    referred_by UUID REFERENCES users(id),
    
    total_swaps INT DEFAULT 0,
    total_volume DECIMAL(36, 18) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE
);

-- 汇率历史表（用于分析）
CREATE TABLE rate_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_currency VARCHAR(20) NOT NULL,
    to_currency VARCHAR(20) NOT NULL,
    rate DECIMAL(36, 18) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (timestamp);
```

---

## 四、服务间通信

### gRPC 服务定义示例

```protobuf
syntax = "proto3";
package swap;

// 交易服务
service SwapService {
  // 创建订单
  rpc CreateOrder(CreateOrderRequest) returns (Order);
  
  // 获取订单详情
  rpc GetOrder(GetOrderRequest) returns (Order);
  
  // 订阅订单状态更新
  rpc SubscribeOrderStatus(OrderStatusRequest) returns (stream OrderStatusUpdate);
  
  // 获取订单列表
  rpc ListOrders(ListOrdersRequest) returns (ListOrdersResponse);
}

message CreateOrderRequest {
  string from_currency = 1;
  string from_network = 2;
  string to_currency = 3;
  string to_network = 4;
  string from_amount = 5;
  string recipient_address = 6;
  optional string refund_address = 7;
  optional string affiliate_code = 8;
  optional string user_id = 9;
}

message Order {
  string id = 1;
  string order_id = 2;
  string status = 3;
  
  string from_currency = 4;
  string to_currency = 5;
  string from_amount = 6;
  string to_amount = 7;
  string exchange_rate = 8;
  
  string deposit_address = 9;
  string recipient_address = 10;
  
  string created_at = 11;
  string expires_at = 12;
  
  repeated Transaction transactions = 13;
}

// 价格服务
service PricingService {
  // 获取实时汇率
  rpc GetRate(GetRateRequest) returns (RateResponse);
  
  // 获取预估报价
  rpc GetQuote(GetQuoteRequest) returns (QuoteResponse);
  
  // 订阅价格流
  rpc SubscribePriceStream(PriceStreamRequest) returns (stream PriceUpdate);
}

message GetRateRequest {
  string from_currency = 1;
  string from_network = 2;
  string to_currency = 3;
  string to_network = 4;
}

message QuoteResponse {
  string from_amount = 1;
  string to_amount = 2;
  string exchange_rate = 3;
  string service_fee = 4;
  string network_fee = 5;
  int64 valid_until = 6;  // Unix timestamp
}
```

---

## 五、部署架构

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                    Production 集群                                   │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                           Ingress Controller                                 │   │
│  │                    (nginx-ingress / traefik)                                 │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                      │                                               │
│  ┌───────────────────────────────────┼───────────────────────────────────────────┐  │
│  │                                   │                                           │  │
│  ▼                                   ▼                                           ▼  │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐       │
│  │   API Pods (3+)     │  │  WebSocket Pods (3+)│  │   Worker Pods (5+)  │       │
│  │   swap-service      │  │   notification-svc  │  │   blockchain-listener│      │
│  │   pricing-service   │  │                     │  │   swap-executor      │      │
│  │   wallet-service    │  │                     │  │   price-updater      │      │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘       │
│                                                                                      │
│  ┌─────────────────────────────────────────────────────────────────────────────┐   │
│  │                        有状态服务 (StatefulSet)                              │   │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │   │
│  │  │  PostgreSQL     │  │   Redis Cluster │  │   Kafka         │             │   │
│  │  │  (Primary + 2 Replica)  │  (6 nodes)       │  (3 brokers)    │             │   │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘             │   │
│  └─────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────┐
│                                    Monitoring 集群                                   │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Prometheus    │  │    Grafana      │  │     Jaeger      │  │      Loki       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 六、高可用与灾备设计

| 组件 | HA 策略 | RPO | RTO |
|------|---------|-----|-----|
| API 服务 | 多副本 + 自动扩缩容 | 0 | < 30s |
| 数据库 | 主从复制 + 自动故障转移 | < 1s | < 60s |
| 缓存 | Redis Cluster 3主3从 | 0 | < 30s |
| 消息队列 | Kafka 3 副本 | 0 | < 60s |
| 区块链数据 | 多节点 RPC 备份 | - | < 30s |
