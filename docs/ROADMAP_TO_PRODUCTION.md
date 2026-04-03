# SwapCoin 生产升级路线图

本路线图基于当前代码与文档（尤其是 `PRODUCTION_READINESS.md` 与 `EXTERNAL_RESOURCES_GUIDE.md`），拆解从「演示版」到「小流量生产」再到「合规生产」的演进步骤。每一阶段都可以单独验收和回滚。

---

## 阶段 0：稳定 Demo 与模式开关（1–2 周）

**目标**：保证当前 Demo 在不接入外部资源时始终稳定可运行，并通过配置清晰区分 Mock / Testnet / Mainnet 模式。

- **配置与模式**
  - 引入全局运行模式配置（环境变量或配置表）：
    - `PRICING_MODE=mock|live`
    - `CHAIN_MODE=mock|testnet|mainnet`
    - `FIAT_MODE=disabled|sandbox|live`
  - 后端根据模式决定：
    - 使用真实聚合器 / 区块链 / 法币 provider 还是返回本地 stub。
    - 在 Demo 模式为 stub 响应增加明确标记（如响应体字段 `demo_mode: true`）。
- **运维**
  - 用 `docker-compose` 与 `QUICKSTART.md` 保证任何人 10 分钟内能启动完整 Demo 环境。

---

## 阶段 1：价格聚合与读链（测试网，只读，不动真钱）（2–3 周）

**目标**：在测试环境中用真实价格与链上数据替换 Mock，但暂不在主网或真钱环境执行兑换。

- **外部资源对接**
  - 按 `EXTERNAL_RESOURCES_GUIDE.md` 申请并配置：
    - 价格与路由：1inch、0x、CoinMarketCap 或 CoinGecko API Key（Sandbox/Dev 级别）。
    - 链节点：Infura / Alchemy 的以太坊测试网（Sepolia/Goerli）。
- **后端改造**
  - 在 `swapcoin-pricing` 中：
    - 优先调用真实聚合器获取报价和价格，失败时再回退到 Mock 常数。
    - 增加聚合器健康检查与超时/熔断策略，避免单个外部服务拖垮整体。
  - 在区块链服务中（`swapcoin-indexer` 或相关模块）：
    - 实现「读链」能力：根据交易哈希 / 区块高度查询链上状态，用于联调节点和 API。

---

## 阶段 2：钱包服务与存款地址（测试网）（3–4 周）

**目标**：在测试网上用真实钱包生成存款地址，并能安全接收测试币，实现「收款这半条链路」。

- **钱包与地址**
  - 启用或完善 `swapcoin-wallet`：
    - 用测试网助记词/私钥实现地址派生（BIP32/BIP39 已在代码中完成）。
    - 先采用软件加密存储（AES + 环境密钥），生产阶段再迁移到 HSM。
  - 修改 `swapcoin-api` 中的 `generate_deposit_address()`：
    - Demo 模式：维持当前随机地址逻辑（避免破坏演示环境）。
    - Testnet/Mainnet 模式：调用钱包服务生成真实地址，并在数据库中记录派生索引/钱包 ID。
- **索引监听**
  - 在测试网实现基础监听：
    - 监听订单对应存款地址的入账交易。
    - 确认数达到阈值后，将订单状态从 `PendingPayment` 更新为 `DepositConfirmed`。

---

## 阶段 3：真实 Swap 执行（测试网 MVP）（3–4 周）

**目标**：在测试网上打通「存款 → 兑换 → 出币」闭环，用少数主流代币验证完整工作流。

- **兑换执行**
  - 使用 `swapcoin-pricing` 返回的报价，调用 1inch / 0x 路由在测试网发起真实兑换交易：
    - 从系统钱包发起兑换交易，并记录交易哈希。
    - 成功后在目标资产上执行出币交易发送到用户收款地址。
- **订单状态机对接链上**
  - 将目前纯数据库驱动的状态机与链上事件打通：
    - `DepositConfirmed` → 发起兑换 → `Swapping`
    - 兑换成功 → 准备出币 → `Sending`
    - 用户收款地址到账 → `Completed`
    - 失败或超时 → `Refunded` 或 `Failed`
- **风控与安全边界（测试网）**
  - 加入额度与频率限制、防止测试网滥用。
  - 对失败交易进行自动回滚与重试逻辑验证。

---

## 阶段 4：跨链 Bridge MVP（测试网）（3–4 周，可与阶段 3 部分并行）

**目标**：选择一条简单跨链路径（如 Ethereum ↔ Polygon 测试网）做 MVP，验证跨链桥架构。

- **外部提供商**
  - 参考 `EXTERNAL_RESOURCES_GUIDE.md`，选型并集成一个桥（LayerZero / Wormhole / Stargate）。
- **后端实现**
  - 在 `swapcoin-bridge` 中实现：
    - 向桥服务获取真实 bridge quote。
    - 发起锁定源链资产和释放目标链资产的跨链交易。
    - 监听桥状态更新订单进度。
- **前端体验**
  - 将 `/bridge` 页从 stub quote 切换到真实数据。
  - 对用户明确标注「测试网试验功能」。

---

## 阶段 5：法币入口（MoonPay / Transak）（4–8 周，可并行推进）

**目标**：准备生产环境所需的法币入金能力，先在 Sandbox 验证，再小流量上线。

- **外部资源**
  - 按 `EXTERNAL_RESOURCES_GUIDE.md` 中流程申请：
    - MoonPay 或 Transak Sandbox 与 Production 商户账号。
    - 完成本公司 KYC/合规资料提交流程。
- **后端与前端集成**
  - 在 `swapcoin-fiat` 中将 `/api/v1/fiat/providers`、`/api/v1/fiat/quote` 从 stub 改为对接真实 provider：
    - 返回可用支付通道、手续费与限额。
    - 处理法币完成后的 Webhook，生成/更新相应订单或账户余额。
  - 前端 `/buy` 页集成官方推荐的 Widget / 跳转方式，标注当前所在环境（Sandbox / Live）。

---

## 阶段 6：Loyalty / Affiliate 从展示升级为真实结算（2–3 周）

**目标**：让忠诚度积分与返佣与真实成交量挂钩，替换当前 stub 数据。

- **后端业务接线**
  - 在订单完成流程中：
    - 调用 `swapcoin-loyalty`，按照订单金额记账积分与现金返现。
    - 若订单带有 `?ref=CODE`，调用 `swapcoin-affiliate` 记录佣金与等级进度。
  - 将以下 API 从 stub 切换到真实服务：
    - `/api/v1/loyalty/dashboard`
    - `/api/v1/loyalty/redeem`
    - `/api/v1/affiliate/dashboard`
- **前端对接**
  - 保持 `/loyalty` 和 `/affiliate` 现有 UI，仅将数据源切换为真实接口。

---

## 阶段 7：安全、监控与合规（4–8 周，与 1–6 阶段并行）

**目标**：从“技术可跑”升级到“可以安全运营”的水平。

- **安全**
  - 将钱包私钥托管迁移到 HSM（AWS CloudHSM / KMS 或等价方案）。
  - 预约并完成至少一次第三方安全审计（Trail of Bits / OpenZeppelin / CertiK 等）。
- **监控与运维**
  - 接入日志、错误追踪与性能监控（如 CloudWatch/ELK + Sentry + DataDog）。
  - 为关键业务指标配置报警（失败率、余额不平、API 不可用等）。
- **合规**
  - 针对目标市场完成 KYC/AML 集成与法律审查（参考 `EXTERNAL_RESOURCES_GUIDE.md` 中 KYC/AML 小节）。

---

## 阶段 8：主网灰度与全面生产上线（持续迭代）

**目标**：在主网小流量跑实盘，逐步放量并开放更多功能。

- **灰度阶段**
  - 主网上仅开放少数主流币种（如 BTC/ETH/USDT）与标准交换（不立即开放最高等级混币）。
  - 设置严格的单笔/单日限额与白名单用户。
  - 通过管理后台与监控系统观察订单成功率、异常类型与外部服务稳定性。
- **全面上线**
  - 安全审计通过、监控与报警稳定后：
    - 提升限额，逐步开放更多币种、跨链桥与混币级别。
    - 正式开放法币入口，并结合合规要求限制服务地区。

---

## 执行与跟踪建议

- 每个阶段在 `PRODUCTION_READINESS.md` 或本文件中维护一个简单的任务清单（√/×），便于全局把控进度。
- 所有「切换 stub → 真实实现」的改动，都应通过环境变量或配置表受控，支持在发现问题时快速回退到 Demo/Mock 模式。

