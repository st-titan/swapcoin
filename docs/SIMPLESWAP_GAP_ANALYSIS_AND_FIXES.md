# 竞品复刻项目 - 功能差距分析与修复说明

本文档对照某第三方加密货币快速交换平台（下称“竞品平台”，原型参考 `https://simpleswap-io.to/`）的官网功能，对本工程（SwapCoin）的未实现项、问题项及已做修复进行说明。

---

## 一、竞品平台官网核心功能对照

| 功能 | 竞品平台官网 | 本工程原状 | 修复后 |
|------|-----------------|------------|--------|
| **导航** | How to, About, Bridge, Loyalty, Staking | Swap, Privacy Swap, History, AI Assistant | ✅ 已对齐：Swap, How to, Bridge, Loyalty, Affiliate, Buy, Support, History, Quotes |
| **即时交换** | 选币对 → 输入金额 → 接收地址 → 生成存款地址 → 确认 | 前端全部 Mock，未调后端 | ✅ 已接真实 API：报价 GET /api/v1/quotes，下单 POST /api/v1/orders，创建后展示存款地址与订单链接 |
| **浮动/固定汇率** | 可选 | 后端支持，前端未区分 | 保持后端；前端默认浮动 |
| **无注册 / 无 KYC** | 支持 | 设计上支持 | 无改动 |
| **1500+ 币种** | 支持 | 依赖 currencies 表 + 价格聚合 | 需配置 API Key 后才有真实价格 |
| **跨链桥** | Bridge 入口 | 页面有，接口 404 | ✅ 已加 stub：GET /api/v1/bridge/quote，返回模拟数据 |
| **忠诚度 / 手续费折扣** | Loyalty | 页面调 /api/v1/loyalty/* 会 404 | ✅ 已加 stub：dashboard、redeem，返回模拟数据 |
| **推荐计划** | Affiliate | 同上 404 | ✅ 已加 stub：GET /api/v1/affiliate/dashboard，结构对齐前端 |
| **法币购买** | 法币入金 | 页面有，接口 404 | ✅ 已加 stub：providers、quote |
| **24/7 客服 / 帮助** | Support、FAQ | 页面有，接口 404 | ✅ 已加 stub：kb/search、tickets |
| **How to** | 教程步骤 | 无独立页 | ✅ 已加 /howto 步骤页 |
| **订单详情与历史** | 查单、进度 | 无订单详情页；历史未接 API | ✅ 已加 /order/[id]、/history，并接 GET /api/v1/orders/:id、/orders/history |
| **混币状态** | - | 按订单的 mixing-status 一直返回假数据 | ✅ 已按订单 ID 查库，根据订单状态返回 PENDING/MIXING/COMPLETED 等 |

---

## 二、已完成的代码修复清单

### 2.1 前端 (Next.js)

1. **SwapForm (`frontend/src/components/swap-form.tsx`)**
   - **原问题**：报价与下单均为前端 Mock，未调后端。
   - **修复**：
     - 使用 `@/lib/api` 的 `getQuote()` 拉取 GET /api/v1/quotes（随金额/币对变化防抖请求）。
     - 使用 `createOrder()` / `createPrivacySwap()` 调用 POST /api/v1/orders 或 /api/v1/privacy-swaps。
     - 创建成功后展示订单号、存款地址、复制按钮，并链接到 `/order/[order_id]`。
     - 报价详情（汇率、服务费、网络费、Provider）改为使用 API 返回数据；无数据时显示占位。

2. **API 封装与 Rewrite (`frontend/src/lib/api.ts` + `next.config.js`)**
   - **原问题**：Rewrite 目标少一层 `/api`，请求会打到后端 `/v1/...` 而非 `/api/v1/...`。
   - **修复**：
     - `next.config.js` 中 `destination` 改为 `${apiUrl}/api/:path*`，保证前端 `/api/*` 转发到后端 `/api/*`。
     - 新增 `frontend/src/lib/api.ts`，统一 `apiUrl()`、`getQuote()`、`createOrder()`、`createPrivacySwap()`、`getOrder()`，便于 SSR/CSR 使用。

3. **导航 (Header)**
   - **原问题**：与竞品平台的 How to / Bridge / Loyalty 等入口不一致。
   - **修复**：导航项改为：Swap, How to, Bridge, Loyalty, Affiliate, Buy, Support, History, Quotes。

4. **订单详情页 (`frontend/src/app/order/[id]/page.tsx`)**
   - **新增**：根据 URL 订单 ID 调用 GET /api/v1/orders/:id，展示状态、金额、币对、收款地址、存款地址（待付款时）；若为隐私单则请求 mixing-status 并展示混币进度。

5. **历史页 (`frontend/src/app/history/page.tsx`)**
   - **新增**：调用 GET /api/v1/orders/history，列表展示订单号、币对、金额、状态、时间，并链接到 `/order/[id]`。

6. **How to 页 (`frontend/src/app/howto/page.tsx`)**
   - **新增**：四步教程（选币对、输金额、填接收地址、确认并发送），与竞品平台的使用流程一致，并引导回首页交换。

### 2.2 后端 (Rust / Axum)

1. **订单维度的混币状态 (`/api/v1/privacy-swaps/:id/mixing-status`)**
   - **原问题**：不区分订单，固定返回同一份 Mock。
   - **修复**：新增 `get_order_mixing_status`，根据订单 ID 查库；按订单状态映射为 PENDING / MIXING / COMPLETED / FAILED 及 progress、anonymity_set，使前端进度与订单一致。

2. **Stub 路由（避免前端 404）**
   - **原问题**：Loyalty、Affiliate、Bridge、Fiat、Support 仅有前端页面，后端无对应路由。
   - **修复**：在 `swapcoin-api` 中增加以下 stub（返回模拟数据，满足前端结构）：
     - GET `/api/v1/loyalty/dashboard`、POST `/api/v1/loyalty/redeem`
     - GET `/api/v1/affiliate/dashboard`（结构与前端 `AffiliateStats` 一致）
     - GET `/api/v1/bridge/quote`
     - GET `/api/v1/fiat/providers`、GET `/api/v1/fiat/quote`
     - GET `/api/v1/support/kb/search`、POST `/api/v1/support/tickets`

3. **Workspace 编译**
   - **原问题**：`Cargo.toml` 中列出不存在的 `crates/swapcoin-mixer`，导致 `cargo check` 失败。
   - **修复**：从 workspace `members` 中移除 `swapcoin-mixer`（若后续补回混币服务可再加入）。

---

## 三、仍为“模拟/未实现”的部分（与 IMPLEMENTATION_STATUS 一致）

以下在文档 `docs/IMPLEMENTATION_STATUS.md` 中已有说明，本次仅做对接与体验修复，**未**改为真实生产逻辑：

| 模块 | 现状 | 说明 |
|------|------|------|
| **价格** | 聚合器需 API Key | 未配置 1inch/0x/CMC 等时，报价 fallback 为硬编码汇率。 |
| **存款地址** | 随机字符串 | `generate_deposit_address()` 仍为假地址，未接钱包/链上生成。 |
| **区块链监听** | 无 | 无节点/索引器，不会真实检测存款与确认。 |
| **混币协议** | 无真实节点 | 混币状态仅按订单状态推算，无 Tornado/CoinJoin 等。 |
| **跨链桥** | Stub | 仅返回模拟 quote，未接 LayerZero/Wormhole 等。 |
| **法币** | Stub | 仅返回模拟 providers/quote，未接 MoonPay/Transak。 |
| **Loyalty / Affiliate** | Stub | 返回固定模拟数据，未接 swapcoin-loyalty / swapcoin-affiliate 业务逻辑。 |

### 3.1 在「不接入外部资源」前提下仍无法实现的竞品功能

对照竞品平台在官网中展示的真实能力，在 **不接入任何外部 API / 区块链节点 / 法币通道** 的前提下，SwapCoin 仍然无法做到：

- **真实的非托管即时兑换**
  - 竞品平台依赖多个流动性提供方进行链上兑换、结算与找零，而当前 SwapCoin：
    - 存款地址为本地随机字符串，未绑定真实钱包或助记词；
    - 无 Web3 钱包服务、签名与广播交易逻辑；
    - 无链上监听，不能根据区块确认自动更新订单状态与发起出币。

- **真实价格聚合与 1500+ 币种全量支持**
  - 竞品平台聚合多家交易所/聚合器的实时价格并支持上千资产；
  - SwapCoin 目前仅有聚合器抽象与缓存层，未配置 1inch / 0x / ParaSwap / CMC 等 API Key，所有报价均为本地 Mock 或回退常数。

- **真实跨链桥**
  - 竞品平台支持跨链兑换（如 ETH ↔ BSC、Solana ↔ Polygon），底层依赖跨链桥或多链流动性；
  - SwapCoin 仅有 `/api/v1/bridge/quote` 本地估算接口，未接入 LayerZero / Wormhole / Stargate 等任何跨链基础设施，也无跨链资金安全保证。

- **真实法币买币能力**
  - 竞品平台使用第三方法币通道（银行卡/Apple Pay 等）完成入金；
  - SwapCoin 现有 `/api/v1/fiat/*` 仅返回模拟 provider/quote，无 MoonPay / Transak 账户、KYC/AML 流程与法币结算通道。

- **面向真实资金的忠诚度与返佣结算**
  - 竞品平台的忠诚度 / 推荐计划与实际成交量、手续费收入挂钩；
  - 本项目虽然在 `swapcoin-loyalty`、`swapcoin-affiliate` crate 中设计了完整的积分与多级返佣模型，但 API 仍使用 stub，且：
    - 没有与真实成交额（链上或中心化交易）对账；
    - 没有法币/加密资产的真实佣金发放流水与清结算；  
    - 在不接入外部交易/支付系统前，这些只能作为「本地积分模拟」存在。

若要达到与上述竞品平台相当的 **真实业务能力**，必须（详见 `docs/EXTERNAL_RESOURCES_GUIDE.md`）：

- 申请并配置价格聚合与跨链桥等外部 API（1inch、0x、CoinMarketCap、LayerZero、MoonPay 等）；
- 部署或接入以太坊/比特币等链节点，支持地址生成、收款监听与交易广播；
- 打通真实法币通道与合规（KYC/AML）服务；
- 将目前的 stub 路由全面替换为 `swapcoin-bridge`、`swapcoin-fiat`、`swapcoin-loyalty`、`swapcoin-affiliate`、`swapcoin-support` 等 crate 的生产级实现。

---

## 四、使用与自测建议

1. **环境变量**
   - 前端：`NEXT_PUBLIC_API_URL` 指向后端（例如 `http://localhost:3000`），不设则默认同。
   - 后端：`DATABASE_URL`、`REDIS_URL` 等按现有文档配置。

2. **验证交换流程**
   - 打开首页 → 选币对、输金额 → 看报价是否来自 API（或 fallback）。
   - 填接收地址 → 点击 Swap Now / Create Private Swap → 应返回订单号与存款地址，并可点进 `/order/SWP-xxx` 与 `/history`。

3. **验证其他页不 404**
   - Bridge、Loyalty、Affiliate、Buy、Support、How to、Quotes、History 应均可打开；涉及 API 的页面应拿到 stub 数据而非网络错误。

---

## 五、文件修改一览

| 文件 | 变更类型 |
|------|-----------|
| `frontend/next.config.js` | 修改：API rewrite 目标增加 `/api` 前缀 |
| `frontend/src/lib/api.ts` | 新增：API 封装 |
| `frontend/src/components/swap-form.tsx` | 修改：接真实报价与下单 API，创建后展示存款地址与订单链接 |
| `frontend/src/components/header.tsx` | 修改：导航项与竞品平台对齐 |
| `frontend/src/app/order/[id]/page.tsx` | 新增：订单详情页 |
| `frontend/src/app/history/page.tsx` | 新增：订单历史页 |
| `frontend/src/app/howto/page.tsx` | 新增：How to 教程页 |
| `backend/crates/swapcoin-api/src/main.rs` | 修改：订单 mixing-status 按订单查库；新增 loyalty/affiliate/bridge/fiat/support stub 路由 |
| `backend/Cargo.toml` | 修改：移除不存在的 swapcoin-mixer 成员 |
| `docs/SIMPLESWAP_GAP_ANALYSIS_AND_FIXES.md` | 新增：本分析文档 |

---

**文档版本**: v1.0  
**最后更新**: 2026-03-07
