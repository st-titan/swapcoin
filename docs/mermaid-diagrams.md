# SwapCoin 架构图 (Mermaid)

## 系统整体架构

```mermaid
graph TB
    subgraph 用户终端层
        Web[Web App<br/>Next.js 14]
        iOS[iOS App<br/>Expo]
        Android[Android App<br/>Expo]
        Bot[Telegram Bot<br/>AI Agent]
    end

    subgraph 接入层
        CDN[CloudFlare<br/>CDN + WAF]
        LB[HAProxy<br/>Load Balancer]
    end

    subgraph API网关
        Kong[Kong Gateway<br/>Rate Limit / Auth]
    end

    subgraph 微服务层
        API[API Service<br/>Axum + Rust]
        Pricing[Pricing Service<br/>Aggregator]
        Wallet[Wallet Service<br/>Multi-chain]
        Blockchain[Blockchain Service<br/>Listeners]
        MCP[MCP Service<br/>AI Interface]
    end

    subgraph 数据层
        PG[(PostgreSQL<br/>Primary DB)]
        Redis[(Redis<br/>Cache)]
        CH[(ClickHouse<br/>Analytics)]
        Kafka[Apache Kafka<br/>Message Queue]
    end

    subgraph 区块链层
        ETH[Ethereum]
        BSC[BSC]
        Polygon[Polygon]
        SOL[Solana]
        BTC[Bitcoin]
        Bridge[Cross-chain<br/>Bridges]
    end

    Web --> CDN
    iOS --> CDN
    Android --> CDN
    Bot --> CDN
    
    CDN --> LB
    LB --> Kong
    
    Kong --> API
    Kong --> Pricing
    
    API --> PG
    API --> Redis
    API --> Kafka
    
    Pricing --> Kafka
    
    Wallet --> ETH
    Wallet --> BSC
    Wallet --> Polygon
    
    Blockchain --> ETH
    Blockchain --> BSC
    Blockchain --> Polygon
    Blockchain --> SOL
    Blockchain --> BTC
    
    MCP --> API
    
    PG --> CH
    Kafka --> CH
```

## 订单生命周期

```mermaid
stateDiagram-v2
    [*] --> Created: 用户提交订单
    Created --> PendingPayment: 生成存款地址
    PendingPayment --> DepositConfirmed: 检测到存款
    PendingPayment --> Expired: 超时(30分钟)
    PendingPayment --> Refunded: 用户要求退款
    
    DepositConfirmed --> Swapping: 开始兑换
    DepositConfirmed --> Refunded: 兑换失败
    
    Swapping --> Sending: 兑换完成
    Swapping --> Failed: 兑换错误
    
    Sending --> Completed: 发送确认
    Sending --> Failed: 发送失败
    
    Completed --> [*]
    Expired --> [*]
    Refunded --> [*]
    Failed --> [*]
```

## AI 智能体交互流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant OC as OpenClaw/ZeroClaw
    participant MCP as MCP Server
    participant API as SwapCoin API
    participant Chain as Blockchain

    U->>OC: "把 1 ETH 换成 BTC"
    OC->>MCP: get_quote(ETH, BTC, 1)
    MCP->>API: GET /quote
    API-->>MCP: Quote: 0.042 BTC
    MCP-->>OC: 报价信息
    OC-->>U: "将收到 0.042 BTC, 确认?"
    
    U->>OC: "确认"
    OC->>MCP: create_swap(params)
    MCP->>API: POST /orders
    API->>Chain: 生成地址
    Chain-->>API: 存款地址
    API-->>MCP: 订单创建成功
    MCP-->>OC: 订单详情
    OC-->>U: "请发送 1 ETH 到 0x..."
    
    loop 监听存款
        Chain-->>API: 检测到存款
        API->>API: 状态更新
        API->>Chain: 发送 BTC
    end
    
    API-->>MCP: 订单完成
    MCP-->>OC: 完成通知
    OC-->>U: "交易完成!"
```

## 价格聚合流程

```mermaid
flowchart LR
    A[用户请求报价] --> B{缓存?}
    B -->|命中| C[返回缓存]
    B -->|未命中| D[并行查询]
    
    D --> E[1inch API]
    D --> F[0x API]
    D --> G[Paraswap API]
    
    E --> H[Aggregator]
    F --> H
    G --> H
    
    H --> I{选择最优}
    I --> J[最高接收金额]
    J --> K[更新缓存]
    K --> L[返回报价]
    
    C --> L
```

## 微服务通信

```mermaid
graph LR
    subgraph API网关
        Kong[Kong]
    end

    subgraph 核心服务
        API[API Service:3000]
        Pricing[Pricing:3001]
        Wallet[Wallet:3002]
        Blockchain[Blockchain:3003]
        MCP[MCP:3004]
    end

    subgraph 消息总线
        K[Kafka]
    end

    Kong -->|HTTP| API
    API -->|gRPC| Pricing
    API -->|gRPC| Wallet
    API -->|gRPC| Blockchain
    
    Pricing -->|Publish| K
    Blockchain -->|Publish| K
    Wallet -->|Publish| K
    
    API -->|Subscribe| K
    
    MCP -->|HTTP| API
```

## 数据流图

```mermaid
graph TB
    subgraph 输入
        U[用户]
        W[钱包连接]
        BC[区块链事件]
    end

    subgraph 处理
        API[API 服务]
        State[状态机]
        Exec[执行引擎]
    end

    subgraph 存储
        DB[(PostgreSQL)]
        Cache[(Redis)]
        ES[(Elasticsearch)]
    end

    subgraph 输出
        UserRes[用户响应]
        BCOut[区块链交易]
        Notify[通知推送]
    end

    U -->|HTTP| API
    W -->|WalletConnect| API
    BC -->|WebSocket| API
    
    API --> State
    State --> DB
    State --> Cache
    
    State --> Exec
    Exec --> BCOut
    
    API --> UserRes
    API --> Notify
    
    DB --> ES
```

## 部署架构

```mermaid
graph TB
    subgraph 外部流量
        Users[全球用户]
    end

    subgraph CDN层
        CF[CloudFlare]
    end

    subgraph K8s集群
        Ingress[Ingress Controller]
        
        subgraph 服务层
            API1[API Pod 1]
            API2[API Pod 2]
            API3[API Pod 3]
        end
        
        subgraph 有状态服务
            PG[(PostgreSQL<br/>StatefulSet)]
            Redis[(Redis Cluster)]
        end
    end

    subgraph 监控
        Prom[Prometheus]
        Graf[Grafana]
        Jaeger[Jaeger]
    end

    Users --> CF
    CF --> Ingress
    Ingress --> API1
    Ingress --> API2
    Ingress --> API3
    
    API1 --> PG
    API1 --> Redis
    API2 --> PG
    API2 --> Redis
    API3 --> PG
    API3 --> Redis
    
    API1 -.-> Prom
    API2 -.-> Prom
    API3 -.-> Prom
    
    Prom --> Graf
```

## 安全架构

```mermaid
graph TB
    subgraph 边界安全
        WAF[CloudFlare WAF]
        Rate[Rate Limiter]
        DDoS[DDoS Protection]
    end

    subgraph 认证授权
        JWT[JWT Validation]
        APIKey[API Key Auth]
        CORS[CORS Policy]
    end

    subgraph 数据安全
        TLS[TLS 1.3]
        mTLS[mTLS Service Mesh]
        Encrypt[Database Encryption]
    end

    subgraph 密钥管理
        HSM[Hardware HSM]
        Vault[HashiCorp Vault]
        KMS[Cloud KMS]
    end

    WAF --> Rate
    Rate --> DDoS
    DDoS --> JWT
    
    JWT --> APIKey
    APIKey --> CORS
    CORS --> TLS
    
    TLS --> mTLS
    mTLS --> Encrypt
    
    HSM --> Vault
    Vault --> KMS
```
