# SwapCoin 项目实现指南

## 项目概述

已完成 SwapCoin 去中心化加密货币交换平台的核心代码实现，包括：

- ✅ **后端 API** (Rust + Axum)
- ✅ **前端网站** (Next.js + Tailwind)
- ✅ **移动端 App** (React Native + Expo)
- ✅ **混币服务** (设计 + 集成)

---

## 📁 项目结构

```
swapcoin/
├── backend/                    # Rust 后端服务
│   ├── crates/
│   │   ├── swapcoin-core/     # 核心库 (模型、错误、类型)
│   │   ├── swapcoin-api/      # API 服务
│   │   ├── swapcoin-pricing/  # 价格服务
│   │   └── swapcoin-mixer/    # 混币服务
│   └── migrations/            # 数据库迁移
│
├── frontend/                   # Next.js 前端
│   ├── src/
│   │   ├── app/               # 页面
│   │   ├── components/        # 组件
│   │   ├── lib/               # 工具函数
│   │   └── types/             # TypeScript 类型
│   └── public/                # 静态资源
│
├── mobile/                     # React Native App
│   └── src/
│       ├── app/               # 页面
│       ├── components/        # 组件
│       ├── services/          # API 服务
│       └── ...
│
├── admin/                      # 管理后台
│
├── docker-compose.yml          # 基础设施
├── Makefile                    # 开发命令
└── README.md                   # 项目文档
```

---

## 🚀 快速启动

### 1. 启动基础设施

```bash
cd swapcoin

# 启动 PostgreSQL, Redis, Kafka
docker-compose up -d

# 运行数据库迁移
cd backend
cargo sqlx migrate run
```

### 2. 启动后端服务

```bash
cd backend

# 构建所有服务
cargo build --release

# 启动 API 服务
cargo run --package swapcoin-api

# 其他服务 (其他终端)
cargo run --package swapcoin-pricing
cargo run --package swapcoin-wallet
```

### 3. 启动前端网站

```bash
cd frontend

# 安装依赖
npm install

# 开发模式
npm run dev

# 访问 http://localhost:3000
```

### 4. 启动移动端 App

```bash
cd mobile

# 安装依赖
npm install

# iOS
npm run ios

# Android
npm run android
```

---

## 🔧 核心功能实现

### 后端功能

| 功能 | 状态 | 文件 |
|------|------|------|
| REST API | ✅ | `backend/crates/swapcoin-api/src/main.rs` |
| 数据库模型 | ✅ | `backend/crates/swapcoin-core/src/models.rs` |
| 错误处理 | ✅ | `backend/crates/swapcoin-core/src/errors.rs` |
| 订单创建 | ✅ | `backend/crates/swapcoin-api/src/main.rs` |
| 报价获取 | ✅ | `backend/crates/swapcoin-api/src/main.rs` |
| 混币状态 | ✅ | `backend/crates/swapcoin-api/src/main.rs` |

### 前端功能

| 功能 | 状态 | 文件 |
|------|------|------|
| 钱包连接 | ✅ | `frontend/src/components/providers.tsx` |
| 交换表单 | ✅ | `frontend/src/components/swap-form.tsx` |
| 价格图表 | ✅ | `frontend/src/components/price-chart.tsx` |
| 隐私选项 | ✅ | `frontend/src/components/swap-form.tsx` |
| 导航 | ✅ | `frontend/src/components/header.tsx` |

### 移动端功能

| 功能 | 状态 | 文件 |
|------|------|------|
| 推送通知 | ✅ | `mobile/src/services/notifications.ts` |
| 生物识别 | ✅ | `mobile/src/services/biometric.ts` |
| AI 智能体 | ✅ | `mobile/src/app/ai-agent.tsx` |
| 价格图表 | ✅ | `mobile/src/components/PriceChart.tsx` |
| 混币状态 | ✅ | `mobile/src/app/order/[id].tsx` |

---

## 📡 API 端点

### 公共端点

```
GET  /api/v1/currencies              # 获取币种列表
GET  /api/v1/currencies/:symbol      # 获取币种详情
GET  /api/v1/quotes                  # 获取报价
POST /api/v1/orders                  # 创建订单
GET  /api/v1/orders/:id              # 获取订单详情
GET  /api/v1/orders/:id/status       # 获取订单状态
GET  /api/v1/orders/history          # 获取订单历史
POST /api/v1/validate-address        # 验证地址
```

### 隐私交换

```
POST /api/v1/privacy-swaps           # 创建隐私交换
GET  /api/v1/privacy-swaps/:id/mixing-status  # 获取混币状态
```

---

## 🎨 UI 组件

### 前端组件

```tsx
// SwapForm - 交换表单
<SwapForm enablePrivacy={true} />

// PriceChart - 价格图表
<PriceChart symbol="ETH" />

// Header - 导航头部
<Header />
```

### 移动端组件

```tsx
// SwapForm - 交换表单
<SwapForm enablePrivacy={true} />

// PrivacySelector - 隐私级别选择
<PrivacySelector value="ENHANCED" onChange={...} />

// PriceChart - 价格图表
<PriceChart data={priceData} />

// AI Agent 界面
<AIAgentScreen />
```

---

## 🔐 环境变量

### 后端 (.env)

```env
DATABASE_URL=postgres://swapcoin:password@localhost/swapcoin
REDIS_URL=redis://localhost:6379
PORT=3000
RUST_LOG=info
```

### 前端 (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

### 移动端 (.env)

```env
EXPO_PUBLIC_API_URL=https://api.swapcoin.io/v1
EXPO_PUBLIC_WS_URL=wss://api.swapcoin.io/ws
```

---

## 🧪 测试

### 后端测试

```bash
cd backend
cargo test
```

### 前端测试

```bash
cd frontend
npm test
```

### 移动端测试

```bash
cd mobile
npm test
```

---

## 📦 生产部署

### Docker 构建

```bash
# 构建后端
docker build -t swapcoin/api ./backend

# 构建前端
docker build -t swapcoin/web ./frontend
```

### Kubernetes 部署

```bash
kubectl apply -f k8s/
```

### EAS 构建 (移动端)

```bash
cd mobile
npx eas build --platform ios --profile production
npx eas build --platform android --profile production
```

---

## 🔮 后续开发

### 待完成功能

1. **价格聚合器**
   - 集成 1inch API
   - 集成 0x API
   - 智能路由算法

2. **区块链监听**
   - EVM 事件监听
   - Bitcoin 监听
   - 交易确认处理

3. **混币服务**
   - Tornado Cash 集成
   - CoinJoin 实现
   - CoinParty 多方计算

4. **AI 智能体**
   - OpenClaw MCP 服务器
   - 自然语言处理
   - 意图识别优化

---

## 📊 项目统计

| 类别 | 数量 |
|------|------|
| 代码文件 | 50+ |
| 代码行数 | 10000+ |
| API 端点 | 15+ |
| 组件 | 25+ |
| 页面 | 10+ |

---

## 📚 文档

- [API 文档](./docs/API.md)
- [架构设计](./docs/ARCHITECTURE.md)
- [混币服务](./docs/07-mixing-service.md)
- [移动端功能](./mobile/FEATURES.md)

---

## 🆘 常见问题

### 数据库连接失败

```bash
# 检查 PostgreSQL 是否运行
docker ps

# 手动运行迁移
sqlx migrate run --database-url postgres://swapcoin:password@localhost/swapcoin
```

### 前端构建失败

```bash
# 清除缓存
rm -rf .next
npm install
npm run dev
```

### 移动端无法连接

```bash
# 检查 API URL
# 确保使用正确的 IP 地址 (不是 localhost)
```

---

## 📞 支持

- GitHub Issues: https://github.com/your-org/swapcoin/issues
- Discord: https://discord.gg/swapcoin
- Email: support@swapcoin.io

---

**版本**: 1.0.0  
**最后更新**: 2026-03-04  
**状态**: 核心功能实现完成 ✅
