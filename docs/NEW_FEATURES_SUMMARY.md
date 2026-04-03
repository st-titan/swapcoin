# SwapCoin 新增功能总结

本文档总结了对竞品平台（原型参考的第三方加密货币快速交换网站）缺失功能的实现。

---

## 1. 价格聚合器 (Pricing Aggregator)

### 实现内容
- **1inch API 集成**: 最高优先级报价源
- **0x API 集成**: 次要报价源
- **ParaSwap API 集成**: 第三报价源
- **价格缓存**: 60秒默认TTL，减少API调用
- **并发报价**: 同时请求多个聚合器，选择最优价格

### API 端点
```
GET  /api/v1/quotes?from=ETH&to=BTC&amount=1&rate_type=fixed
GET  /api/v1/quotes/compare  # 获取所有报价对比
GET  /api/v1/prices/:symbol  # 获取代币价格
GET  /api/v1/admin/pricing/health  # 聚合器健康检查
```

### 配置
```bash
ONEINCH_API_KEY=your_key
ZEROX_API_KEY=your_key
```

---

## 2. 币种同步 (Token Sync)

### 实现内容
- **CoinMarketCap 集成**: 获取1500+币种数据
- **自动同步**: 从聚合器获取代币列表
- **数据库缓存**: 存储在 PostgreSQL 中
- **价格更新**: 定期更新代币价格

### 支持的币种
- 1500+ 加密货币
- 主流代币: BTC, ETH, USDT, USDC, BNB, SOL, etc.
- 小众代币: 通过 CMC API 自动获取

---

## 3. 跨链交换 (Cross-Chain Bridge)

### 实现内容
- **LayerZero 集成**: 支持 EVM 链间传输
- **Wormhole 集成**: 支持 Solana 跨链
- **Stargate 集成**: 基于 LayerZero 的流动性传输
- **智能路由**: 选择最优跨链方案

### 支持的链
| 链 | LayerZero | Wormhole | Stargate |
|---|:---------:|:--------:|:--------:|
| Ethereum | ✅ | ✅ | ✅ |
| BSC | ✅ | ✅ | ✅ |
| Polygon | ✅ | ✅ | ✅ |
| Arbitrum | ✅ | ✅ | ✅ |
| Optimism | ✅ | ✅ | ✅ |
| Avalanche | ✅ | ✅ | ✅ |
| Base | ✅ | ✅ | ✅ |
| Solana | ❌ | ✅ | ❌ |

---

## 4. Affiliate 推荐系统

### 实现内容
- **5级佣金体系**: Bronze/Silver/Gold/Platinum/Diamond
- **自动升级**: 根据推荐数量自动升级等级
- **佣金计算**: 0.25% - 0.75% 交易佣金
- **提现系统**: 支持 USDC/USDT 提现

### 佣金等级
| 等级 | 最低推荐 | 佣金率 |
|------|---------|--------|
| Bronze | 0 | 0.25% |
| Silver | 10 | 0.30% |
| Gold | 50 | 0.40% |
| Platinum | 200 | 0.50% |
| Diamond | 500 | 0.75% |

### API 端点
```
POST /api/v1/affiliate/create
GET  /api/v1/affiliate/dashboard
GET  /api/v1/affiliate/stats
POST /api/v1/affiliate/payout
```

---

## 5. 忠诚度计划 (Loyalty Program)

### 实现内容
- **6级会员体系**: 基于积分自动升级
- **现金返还**: 每笔交易返现 0.05% - 0.50%
- **手续费折扣**: 最高 0.25% 折扣
- **积分商城**: 用积分兑换奖励

### 等级体系
| 等级 | 积分要求 | 现金返还 | 手续费折扣 |
|------|---------|---------|-----------|
| None | 0 | 0% | 0% |
| Member | 1 | 0.05% | 0% |
| Silver | 1,000 | 0.10% | 0.05% |
| Gold | 5,000 | 0.20% | 0.10% |
| Platinum | 20,000 | 0.30% | 0.15% |
| Diamond | 50,000 | 0.50% | 0.25% |

### 积分获取
- 现金返还: 1 积分 = $0.01
- 推荐奖励: 根据推荐人等级
- 活动奖励: 不定期活动赠送

### 可用奖励
- 5% 手续费折扣券 (1000积分)
- 10% 手续费折扣券 (2000积分)
- 2倍返现加速 (5000积分)
- VIP 支持 (3000积分)
- 0手续费周 (10000积分)

---

## 6. 法币购买 (Fiat On-ramp)

### 实现内容
- **MoonPay 集成**: 支持信用卡/借记卡/银行转账
- **Transak 集成**: 支持更多地区和支付方式
- **多种法币**: USD, EUR, GBP, CAD, AUD, JPY, CHF
- **智能选择**: 自动选择最优提供商

### 支付方式
- 信用卡
- 借记卡
- 银行转账
- Apple Pay
- Google Pay
- SEPA

### 费用
| 提供商 | 费率 | 最低金额 |
|--------|------|---------|
| MoonPay | 4.5% | $30 |
| Transak | 3.9% | $25 |

### API 端点
```
GET  /api/v1/fiat/providers
GET  /api/v1/fiat/quote
POST /api/v1/fiat/purchase
GET  /api/v1/fiat/status/:tx_id
```

---

## 7. 固定/浮动汇率 (Fixed/Floating Rate)

### 实现内容
- **固定汇率**: 锁定2-10分钟，保证到账金额
- **浮动汇率**: 实时市场最优价格
- **价格保护**: 固定汇率期间价格变动保护

### 实现方式
- 报价时通过 `rate_type` 参数指定
- 固定汇率使用缓存价格
- 浮动汇率实时从聚合器获取

### API 使用
```bash
# 固定汇率
curl "/api/v1/quotes?from=ETH&to=BTC&amount=1&rate_type=fixed"

# 浮动汇率
curl "/api/v1/quotes?from=ETH&to=BTC&amount=1&rate_type=floating"
```

---

## 8. 客户支持系统 (Customer Support)

### 实现内容
- **工单系统**: 创建、分配、跟踪支持请求
- **知识库**: FAQ 和自助服务文章
- **实时聊天**: WebSocket 实时客服
- **SLA 监控**: 响应时间跟踪

### 工单分类
- General (一般咨询)
- Order Issue (订单问题)
- Payment Issue (支付问题)
- Technical (技术问题)
- Account (账户问题)
- Complaint (投诉)
- Feature Request (功能建议)

### API 端点
```
POST /api/v1/support/tickets
GET  /api/v1/support/tickets/:id
POST /api/v1/support/tickets/:id/messages
GET  /api/v1/support/tickets/:id/messages
GET  /api/v1/support/kb/search?q=query
GET  /api/v1/support/chat/start
POST /api/v1/support/chat/:id/message
```

### 知识库示例文章
- 如何进行交换
- 了解交换费用
- 隐私交换说明
- 交换处理时间
- 交换失败处理

---

## 数据库迁移

执行以下迁移以创建所需表：

```bash
cd swapcoin/backend
cargo sqlx migrate run
```

迁移文件：
1. `001_initial_schema.sql` - 初始表结构
2. `002_affiliate_system.sql` - Affiliate 系统
3. `003_loyalty_program.sql` - 忠诚度计划
4. `004_support_system.sql` - 客户支持系统

---

## 项目结构更新

```
backend/crates/
├── swapcoin-api          # API 服务
├── swapcoin-core         # 核心类型
├── swapcoin-pricing      # 价格聚合器 ⭐ 新增
├── swapcoin-bridge       # 跨链桥 ⭐ 新增
├── swapcoin-affiliate    # Affiliate 系统 ⭐ 新增
├── swapcoin-loyalty      # 忠诚度计划 ⭐ 新增
├── swapcoin-fiat         # 法币购买 ⭐ 新增
└── swapcoin-support      # 客户支持 ⭐ 新增
```

---

## 下一步工作

虽然核心功能已实现，但以下工作仍需要完成：

1. **API 集成**: 获取真实的 API Key 并测试
2. **区块链监听**: 实现真实的事件监听服务
3. **混币服务**: 部署 Tornado Cash/CoinJoin 节点
4. **前端集成**: 在 Web/移动端添加新功能界面
5. **测试覆盖**: 编写单元测试和集成测试
6. **安全审计**: 进行代码审计和渗透测试

---

**总计新增**: 8 个核心功能模块
**代码行数**: 约 5000+ 行 Rust 代码
**数据库表**: 15+ 张新表
