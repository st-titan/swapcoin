# SwapCoin 外部资源申请完整指南

本文档详细列出所有需要申请的外部资源，包括申请步骤、所需材料、审核时间和费用。

---

## 1. 区块链基础设施

### 1.1 Ethereum 节点 (必需)

#### 选项 A: Infura (推荐)

**申请步骤：**
1. 访问 https://infura.io
2. 点击 "Sign Up" 注册账号
3. 验证邮箱
4. 登录后创建新项目
5. 选择网络：
   - Mainnet (主网 - 生产必需)
   - Goerli (测试网 - 开发测试)
   - Sepolia (测试网 - 推荐)
6. 复制 API Key

**配置代码：**
```bash
# .env
INFURA_API_KEY=your_api_key
INFURA_WS_URL=wss://mainnet.infura.io/ws/v3/your_api_key
INFURA_HTTP_URL=https://mainnet.infura.io/v3/your_api_key
```

**费用：**
| 等级 | 价格 | 限制 |
|------|------|------|
| Free | $0 | 100,000 requests/day |
| Developer | $50/月 | 200,000 requests/day |
| Growth | $225/月 | 1M requests/day |
| Scale | $450/月 | 5M requests/day |

**审核时间：** 即时 (自动)

---

#### 选项 B: Alchemy

**申请步骤：**
1. 访问 https://www.alchemy.com
2. 注册账号
3. 创建 App
4. 选择链：Ethereum
5. 选择网络：Mainnet
6. 复制 HTTP 和 WebSocket URL

**优势：** 更好的 WebSocket 支持

**费用：**
| 等级 | 价格 | 限制 |
|------|------|------|
| Free | $0 | 300M compute units/月 |
| Growth | $49/月 | 400M + $69/额外 100M |

---

### 1.2 Bitcoin 节点 (必需)

#### 选项 A: BlockCypher (推荐)

**申请步骤：**
1. 访问 https://www.blockcypher.com
2. 注册账号
3. 进入 Dashboard
4. 获取 API Token

**费用：** Free tier 足够小规模使用

#### 选项 B: 自建 Bitcoin Core

**服务器要求：**
```yaml
CPU: 4 核
RAM: 16GB
存储: 1TB SSD
带宽: 100Mbps
系统: Ubuntu 22.04 LTS
```

**安装步骤：**
```bash
# 1. 安装依赖
sudo apt-get update
sudo apt-get install build-essential libtool autotools-dev automake pkg-config bsdmainutils python3

# 2. 下载 Bitcoin Core
wget https://bitcoincore.org/bin/bitcoin-core-26.0/bitcoin-26.0-x86_64-linux-gnu.tar.gz
tar -xzf bitcoin-26.0-x86_64-linux-gnu.tar.gz
sudo cp bitcoin-26.0/bin/* /usr/local/bin/

# 3. 配置
mkdir ~/.bitcoin
cat > ~/.bitcoin/bitcoin.conf << EOF
server=1
rpcuser=swapcoin
rpcpassword=your_secure_password
txindex=1
rpcallowip=127.0.0.1
rpcport=8332
EOF

# 4. 启动
bitcoind -daemon

# 5. 等待同步 (需要 1-7 天)
bitcoin-cli getblockchaininfo
```

**费用：** 服务器 $100-200/月

---

## 2. 价格数据 API

### 2.1 1inch API (必需 - 交换路由)

**申请步骤：**
1. 访问 https://portal.1inch.dev
2. 点击 "Sign Up"
3. 验证邮箱
4. 完成 KYC (上传身份证/护照)
5. 等待审核 (1-3 工作日)
6. 创建 API Key
7. 配置域名白名单

**所需材料：**
- 身份证/护照
- 公司注册证明 (如果是公司)
- 项目描述 (用 SwapCoin 做什么)
- 预计交易量

**审核问题示例：**
```
What is your project?
- SwapCoin is a non-custodial cryptocurrency exchange with privacy features

What is your expected volume?
- Initial: $10,000/day, Growing to $100,000/day in 6 months

Do you have a website?
- https://swapcoin.io

Are you regulated?
- Working on compliance in [你的地区]
```

**费用：**
| 等级 | 价格 | 限制 |
|------|------|------|
| Starter | $0 | 基本功能，有限制 |
| Developer | $100/月 | 完整 API |
| Enterprise | 定制 | 无限 |

**审核时间：** 1-3 工作日

---

### 2.2 0x API (备选 - 必需)

**申请步骤：**
1. 访问 https://0x.org
2. 点击 "Get API Key"
3. 注册账号
4. 自动生成 API Key (即时)

**费用：** Free tier 足够小规模

**限制：** 每秒 3 请求 (免费版)

---

### 2.3 CoinMarketCap API (必需 - 价格数据)

**申请步骤：**
1. 访问 https://coinmarketcap.com/api
2. 点击 "Get Your API Key Now"
3. 注册账号
4. 选择计划：
   - Basic (Free) - 10k calls/month
   - Hobbyist ($79/月) - 100k calls/month
   - Startup ($179/月) - 500k calls/month
5. 复制 API Key

**配置代码：**
```bash
CMC_API_KEY=your_api_key
```

**审核时间：** 即时

---

### 2.4 CoinGecko API (备选 - 免费)

**申请步骤：**
1. 访问 https://www.coingecko.com/en/api
2. 点击 "Create Demo Account"
3. 注册账号
4. 获取 API Key

**限制：**
- Demo: 10-30 calls/minute
- Analyst ($103/月): 500 calls/minute

**审核时间：** 即时

---

## 3. 跨链桥服务

### 3.1 LayerZero (可选)

**申请步骤：**
1. 访问 https://layerzero.network
2. 点击 "Contact" 或发送邮件到 business@layerzero.network
3. 填写表单：
   - 公司名称
   - 项目描述
   - 预计交易量
   - 技术团队规模
4. 等待商务团队联系

**审核时间：** 1-2 周

**费用：** 按交易量计费

---

### 3.2 Wormhole (可选)

**文档：** https://docs.wormhole.com

**无需申请**，直接集成：
```typescript
import { wormhole } from '@wormhole-foundation/sdk';
```

**费用：** 仅 Gas 费

---

## 4. 法币支付提供商 (必需 - 如果要法币入口)

### 4.1 MoonPay (推荐)

**申请步骤：**

**第 1 步：预申请**
1. 访问 https://www.moonpay.com/business
2. 点击 "Get Started"
3. 填写预申请表：
   ```
   Business Name: SwapCoin
   Business Website: https://swapcoin.io
   Business Email: business@swapcoin.io
   Estimated Volume: $500,000/month
   Countries: USA, EU, UK, Japan
   ```

**第 2 步：KYC/AML**
4. 收到邮件后，提交：
   - 公司注册证书
   - 营业执照
   - 法人身份证/护照
   - 公司银行账户证明
   - 业务计划书
   - 合规政策文档

**第 3 步：技术集成**
5. 获取 Sandbox API Key
6. 开发集成 (2-3 周)
7. 提交技术审核

**第 4 步：上线**
8. 获取 Production API Key
9. 签署合同
10. 上线

**所需材料清单：**
```
公司文件：
- 公司注册证书 (Certificate of Incorporation)
- 营业执照
- 公司章程
- 股权结构表

身份验证：
- 法人护照/身份证
- 法人地址证明 (水电账单)
- 主要股东身份证明

财务文件：
- 公司银行账户证明
- 最近 3 个月银行流水
- 审计报告 (如有)

合规文件：
- AML/KYC 政策
- 隐私政策
- 用户协议
- 风险管理政策
```

**审核时间：** 4-8 周

**费用：** 4.5% + $0.30/笔

---

### 4.2 Transak (备选)

**申请步骤：**
1. 访问 https://transak.com
2. 点击 "Partner with Us"
3. 填写表单
4. 等待联系 (1-2 工作日)
5. 提交公司文件
6. 技术集成
7. 审核通过

**审核时间：** 2-4 周

**费用：** 3.9%

---

## 5. 安全与合规

### 5.1 HSM (硬件安全模块)

#### AWS CloudHSM

**申请步骤：**
1. 登录 AWS Console
2. 搜索 "CloudHSM"
3. 创建集群
4. 初始化 HSM
5. 创建密钥

**费用：** $1.45/HSM/小时 ≈ $1,050/月

#### Azure Dedicated HSM

**申请步骤：**
1. 登录 Azure Portal
2. 搜索 "Dedicated HSM"
3. 提交申请 (需要审批)
4. 配置 HSM

**费用：** 约 $4,000/月

---

### 5.2 安全审计 (必需)

#### 推荐公司

**1. Trail of Bits (顶级)**
- 网站：https://www.trailofbits.com
- 联系：contracts@trailofbits.com
- 费用：$100,000-300,000
- 时间：4-8 周
- 等待时间：2-3 个月

**申请步骤：**
1. 发送邮件介绍项目
2. 签署 NDA
3. 提交代码仓库
4. 确定审计范围
5. 签署合同
6. 开始审计

**2. OpenZeppelin (知名)**
- 网站：https://www.openzeppelin.com
- 费用：$50,000-150,000
- 时间：4-6 周

**3. CertiK (性价比高)**
- 网站：https://www.certik.com
- 费用：$30,000-80,000
- 时间：2-4 周

---

### 5.3 KYC 提供商 (法币入口必需)

#### Onfido

**申请步骤：**
1. 访问 https://onfido.com
2. 点击 "Get Started"
3. 注册商务账号
4. 提交公司文件
5. 获取 API Key

**费用：** $1-2/验证

#### Jumio

**申请步骤：**
1. 访问 https://www.jumio.com
2. 联系销售
3. 商务洽谈
4. 技术集成

**费用：** $2-3/验证

---

### 5.4 反洗钱 (AML) 监控

#### Chainalysis

**申请步骤：**
1. 访问 https://www.chainalysis.com
2. 点击 "Request Demo"
3. 填写表单
4. 销售联系
5. 商务谈判

**费用：** $10,000-50,000/年

#### Elliptic

**申请步骤：**
1. 访问 https://www.elliptic.co
2. 联系销售
3. 技术评估
4. 签署合同

**费用：** $20,000-80,000/年

---

## 6. 云服务与监控

### 6.1 AWS 账号

**申请步骤：**
1. 访问 https://aws.amazon.com
2. 注册账号
3. 绑定信用卡
4. 验证手机号
5. 选择支持计划 (Business $100/月 推荐)

**启用服务：**
- EC2 (服务器)
- RDS (PostgreSQL)
- ElastiCache (Redis)
- CloudWatch (监控)

---

### 6.2 错误追踪: Sentry

**申请步骤：**
1. 访问 https://sentry.io
2. 注册账号
3. 创建项目
4. 获取 DSN
5. 集成 SDK

**费用：** $26/月起

---

### 6.3 性能监控: DataDog

**申请步骤：**
1. 访问 https://www.datadoghq.com
2. 注册试用
3. 安装 Agent
4. 配置监控

**费用：** $70/月起

---

## 7. 域名与 SSL

### 7.1 域名注册

**推荐：** Namecheap / Cloudflare

**申请步骤：**
1. 搜索域名可用性
2. 添加到购物车
3. 注册账号
4. 支付 ($10-50/年)
5. 配置 DNS

**必需域名：**
- swapcoin.io (主站)
- api.swapcoin.io (API)
- admin.swapcoin.io (管理后台)

---

### 7.2 SSL 证书

**推荐：** Let's Encrypt (免费) 或 Cloudflare (免费)

**Let's Encrypt 申请：**
```bash
# 安装 Certbot
sudo apt-get install certbot

# 申请证书
sudo certbot certonly --standalone -d swapcoin.io -d www.swapcoin.io
```

---

## 8. 通讯与协作

### 8.1 邮件服务: SendGrid

**申请步骤：**
1. 访问 https://sendgrid.com
2. 注册账号
3. 验证域名
4. 获取 API Key

**费用：** Free: 100 emails/day

---

### 8.2 短信服务: Twilio

**申请步骤：**
1. 访问 https://www.twilio.com
2. 注册账号
3. 验证手机号
4. 获取 Account SID 和 Auth Token
5. 购买手机号 ($1/月)

---

## 📋 申请顺序建议

### 第 1 周 (基础)
1. AWS 账号 - 即时
2. Infura API Key - 即时
3. 域名注册 - 即时
4. CoinMarketCap API - 即时

### 第 2-3 周 (核心 API)
5. 1inch API - 等待审核 1-3 天
6. 0x API - 即时
7. Alchemy API - 即时

### 第 4-8 周 (法币)
8. MoonPay 商户申请 - 4-8 周
9. 或 Transak 申请 - 2-4 周

### 第 2-3 个月 (安全)
10. 安全审计预约 - 等待 2-3 个月
11. HSM 配置 - 1-2 周

### 第 3-4 个月 (合规)
12. KYC 提供商 - 1-2 周
13. AML 系统 - 2-4 周
14. 法律咨询 - 持续

---

## 💰 总成本估算 (月度)

### 开发测试阶段
```
Infura:           $0 (Free tier)
BlockCypher:      $0 (Free tier)
CMC API:          $0 (Free tier)
域名:              $10
服务器 (1x):       $50
监控:              $0 (Free tier)
------------------------
总计:              $60/月
```

### 生产阶段 (小规模)
```
Infura:           $225 (Growth)
服务器 (3x):       $300
数据库:            $200
Redis:             $100
监控:              $200
邮件:              $50
------------------------
小计:              $1,075/月

1inch API:        $100
安全审计:          $8,333 ($100k/年)
HSM:              $1,000
KYC:              $500
AML:              $2,000
------------------------
总计:              $13,008/月
```

### 生产阶段 (中等规模)
```
基础设施:          $3,000
API 服务:          $1,000
安全合规:          $10,000
------------------------
总计:              $14,000/月
```

---

## 📞 紧急联系方式

如果遇到问题：

| 服务 | 支持邮箱/方式 |
|------|--------------|
| Infura | support@infura.io |
| 1inch | dev@1inch.io |
| MoonPay | partners@moonpay.com |
| AWS | AWS Support Console |
| SendGrid | support@sendgrid.com |

---

## ⏱️ 时间线总结

| 阶段 | 时间 | 关键任务 |
|------|------|---------|
| Week 1 | 即时 | AWS, Infura, 域名 |
| Week 2-3 | 1-3天 | 1inch, 0x, CMC |
| Week 4-8 | 4-8周 | MoonPay/Transak |
| Month 2-3 | 2-3月 | 安全审计 |
| Month 3-4 | 1-2月 | 合规认证 |
| **总计** | **4-6个月** | 全部完成 |

---

**建议：** 立即开始申请 1inch 和 MoonPay，因为它们的审核时间最长。同时可以先使用免费版服务进行开发测试。
