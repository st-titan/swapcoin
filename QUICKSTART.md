# SwapCoin 快速启动指南

## 环境准备

### 1. 安装依赖

```bash
# Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# Node.js
npm install -g pnpm

# Docker
curl -fsSL https://get.docker.com | sh

# Kubernetes 工具
snap install kubectl
snap install helm
```

### 2. 克隆项目

```bash
git clone https://github.com/your-org/swapcoin.git
cd swapcoin
```

## 本地开发

### 启动基础设施

```bash
make infra-up
```

这将启动:
- PostgreSQL (端口 5432)
- Redis (端口 6379)
- Kafka (端口 9092)
- ClickHouse (端口 8123)

### 数据库迁移

```bash
make migrate
```

### 启动后端服务

```bash
# 终端 1: API 服务
cargo run --package swapcoin-api

# 终端 2: 价格服务
cargo run --package swapcoin-pricing

# 终端 3: 钱包服务
cargo run --package swapcoin-wallet

# 终端 4: MCP 服务 (AI 接口)
cargo run --package swapcoin-mcp
```

### 启动前端

```bash
cd frontend
pnpm install
pnpm dev
```

访问 http://localhost:3000

## API 测试

### 获取报价

```bash
curl "http://localhost:3000/api/v1/quote?from=ETH&to=BTC&amount=1"
```

### 创建订单

```bash
curl -X POST "http://localhost:3000/api/v1/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "from_currency": "ETH",
    "to_currency": "BTC",
    "from_amount": "1",
    "recipient_address": "bc1q..."
  }'
```

## AI 智能体配置

### OpenClaw

1. 安装 OpenClaw:
```bash
curl -sL https://openclaw.io/install.sh | bash
```

2. 配置 MCP:
```bash
cat > ~/.openclaw/config.json << 'EOF'
{
  "mcpServers": {
    "swapcoin": {
      "command": "cargo",
      "args": ["run", "--package", "swapcoin-mcp"],
      "env": {
        "SWAPCOIN_API_URL": "http://localhost:3000"
      }
    }
  }
}
EOF
```

3. 启动 OpenClaw:
```bash
openclaw --config ~/.openclaw/config.json
```

### ZeroClaw

1. 编译 ZeroClaw 插件:
```bash
cd ai-agents/zeroclaw-skill
cargo build --release
```

2. 配置 ZeroClaw:
```toml
# ~/.zeroclaw/config.toml
[skills]
swapcoin = { path = "target/release/libswapcoin_zeroclaw.so" }
```

## 生产部署

### 构建镜像

```bash
make docker-build
```

### 部署到 Kubernetes

```bash
# 配置环境变量
export KUBECONFIG=~/.kube/swapcoin-config

# 部署
make deploy-prod

# 查看状态
kubectl get pods -n swapcoin
kubectl logs -f deployment/api -n swapcoin
```

## 监控

### 访问 Grafana

```bash
kubectl port-forward svc/grafana 3000:3000 -n monitoring
```

访问 http://localhost:3000 (admin/admin)

### 查看日志

```bash
# 所有服务日志
kubectl logs -l app=swapcoin -n swapcoin --all-containers

# 特定服务
kubectl logs -l app=api -n swapcoin
```

## 常见问题

### 1. 数据库连接失败

```bash
# 检查 PostgreSQL 是否运行
docker-compose ps postgres

# 手动连接测试
psql -h localhost -U swapcoin -d swapcoin
```

### 2. 区块链 RPC 连接失败

```bash
# 检查环境变量
export ETH_RPC_URL=https://your-rpc-endpoint

# 或使用本地节点
make infra-up  # 包含 Anvil 本地节点
```

### 3. AI 智能体无法连接

```bash
# 检查 MCP 服务是否运行
curl http://localhost:3004/health

# 检查 OpenClaw 配置
openclaw --validate
```

## 下一步

1. 阅读 [架构设计文档](docs/ARCHITECTURE.md)
2. 查看 [API 文档](docs/API.md)
3. 了解 [AI 集成](docs/04-ai-agent-interface.md)
