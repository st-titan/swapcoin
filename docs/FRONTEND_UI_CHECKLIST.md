# 前端界面开发清单

本文档列出需要为新增功能开发的所有前端界面。

---

## 概述

后端 API 已实现，但用户还没有界面可以使用这些功能。需要为 **Web** 和 **移动端** 添加相应页面。

---

## Web 前端 (Next.js)

### 1. 价格聚合页面
```
文件: frontend/src/app/quotes/page.tsx
功能: 显示多个聚合器的报价对比
API: GET /api/v1/quotes/compare
```

**界面元素:**
- 币种选择器 (From/To)
- 金额输入
- 报价对比表格
  - 1inch 报价
  - 0x 报价
  - ParaSwap 报价
  - 最优报价高亮
- 费率详情展开
- 刷新按钮

---

### 2. 跨链桥页面
```
文件: frontend/src/app/bridge/page.tsx
功能: 跨链资产转移
API: GET /api/v1/bridge/quote
     POST /api/v1/bridge/transfer
```

**界面元素:**
- 源链选择器 (带链图标)
- 目标链选择器
- 代币选择器
- 金额输入
- 预估时间和费用显示
- 桥接提供商选择 (LayerZero/Wormhole)
- 确认按钮

---

### 3. Affiliate 推荐页面 ⭐ 示例已完成
```
文件: frontend/src/app/affiliate/page.tsx ✅
功能: 推荐赚钱面板
API: GET /api/v1/affiliate/dashboard
     POST /api/v1/affiliate/payout
```

**界面元素:**
- 推荐链接显示
- 复制/分享按钮
- 统计卡片 (推荐人数、收益)
- 等级进度条
- 提现表单
- 收益历史表格

---

### 4. 会员积分页面
```
文件: frontend/src/app/loyalty/page.tsx
功能: 忠诚度计划面板
API: GET /api/v1/loyalty/dashboard
     POST /api/v1/loyalty/redeem
```

**界面元素:**
- 等级徽章显示
- 积分余额
- 进度条 (到下一级)
- 返现历史列表
- 奖励商城网格
- 兑换按钮

---

### 5. 法币购买页面
```
文件: frontend/src/app/buy/page.tsx
功能: 用信用卡买币
API: GET /api/v1/fiat/providers
     GET /api/v1/fiat/quote
     POST /api/v1/fiat/purchase
```

**界面元素:**
- 法币币种选择 (USD/EUR/GBP)
- 加密货币选择
- 金额输入
- 支付方式选择
- 费用明细卡片
- 提供商对比
- 安全支付按钮

---

### 6. 客户支持页面
```
文件: frontend/src/app/support/page.tsx
功能: 帮助中心
API: GET /api/v1/support/kb/search
     POST /api/v1/support/tickets
```

**界面元素:**
- 搜索框
- 知识库分类列表
- 热门文章
- 创建工单表单
- 工单状态查询
- 在线聊天窗口

---

## 移动端 (React Native)

### 1. 价格比较界面
```
文件: mobile/src/app/quotes.tsx
功能: 查看所有报价对比
```

**界面元素:**
- 顶部币种选择
- 报价卡片列表
- 最优报价标记
- 滑动手势切换

---

### 2. 跨链桥界面
```
文件: mobile/src/app/bridge.tsx
功能: 跨链转账
```

**界面元素:**
- 链选择器 (模态框)
- 代币图标网格
- 金额输入
- 费用摘要卡片
- 滑动确认

---

### 3. 推荐赚钱界面 ⭐ 示例已完成
```
文件: mobile/src/app/affiliate.tsx ✅
功能: Affiliate 面板
```

**界面元素:**
- 推荐码大字体显示
- 一键复制
- 分享按钮 (调起系统分享)
- 统计卡片网格
- 收益图表
- 提现按钮

---

### 4. 会员中心界面
```
文件: mobile/src/app/loyalty.tsx
功能: 积分和会员
```

**界面元素:**
- 等级徽章 (带动画)
- 积分大数字显示
- 进度圆环
- 返现记录时间线
- 奖励卡片滑动

---

### 5. 买币界面
```
文件: mobile/src/app/buy-crypto.tsx
功能: 法币入金
```

**界面元素:**
- 法币/加密货币选择器
- 快速金额按钮 ($50/$100/$500)
- 支付方式图标
- 费用明细折叠
- 安全认证提示

---

### 6. 客服界面
```
文件: mobile/src/app/support.tsx
功能: 帮助中心
```

**界面元素:**
- 搜索框
- FAQ 手风琴列表
- 工单卡片列表
- 聊天入口浮动按钮
- 拨打电话快捷方式

---

## 共享组件

### Web 组件
```
frontend/src/components/
├── pricing/
│   ├── QuoteCard.tsx           # 报价卡片
│   ├── QuoteComparison.tsx     # 报价对比表
│   └── PriceChart.tsx          # 价格走势图
├── bridge/
│   ├── ChainSelector.tsx       # 链选择器
│   ├── BridgeQuoteCard.tsx     # 桥接报价卡片
│   └── TransferStatus.tsx      # 转账状态
├── affiliate/
│   ├── ReferralLink.tsx        # 推荐链接组件
│   ├── TierBadge.tsx           # 等级徽章
│   └── EarningsChart.tsx       # 收益图表
├── loyalty/
│   ├── PointsCard.tsx          # 积分卡片
│   ├── TierProgress.tsx        # 等级进度
│   └── RewardCard.tsx          # 奖励卡片
└── support/
    ├── TicketList.tsx          # 工单列表
    ├── ChatWindow.tsx          # 聊天窗口
    └── ArticleCard.tsx         # 文章卡片
```

### 移动端组件
```
mobile/src/components/
├── pricing/
│   ├── QuoteCard.tsx
│   └── QuoteComparison.tsx
├── bridge/
│   ├── ChainSelector.tsx
│   └── BridgeStatus.tsx
├── affiliate/
│   ├── ReferralLink.tsx
│   └── EarningsChart.tsx
├── loyalty/
│   ├── PointsDisplay.tsx
│   └── RewardGrid.tsx
└── support/
    ├── TicketItem.tsx
    └── ChatBubble.tsx
```

---

## API 集成示例

### Affiliate 页面数据获取
```typescript
// Web 和移动端通用的 hooks
const useAffiliateStats = () => {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch('/api/v1/affiliate/dashboard')
      .then(r => r.json())
      .then(data => setStats(data.data));
  }, []);
  
  return stats;
};
```

### 跨链报价获取
```typescript
const getBridgeQuote = async (params) => {
  const response = await fetch(
    `/api/v1/bridge/quote?` +
    `from_chain=${params.fromChain}&` +
    `to_chain=${params.toChain}&` +
    `amount=${params.amount}`
  );
  return response.json();
};
```

---

## 开发优先级

### P0 (必需)
1. ✅ Affiliate 页面 (示例已完成)
2. 价格聚合显示
3. 会员积分页面

### P1 (重要)
4. 跨链桥界面
5. 法币购买界面
6. 客户支持页面

### P2 (优化)
7. 高级图表
8. 数据导出
9. 多语言支持

---

## 样式统一

### Web 颜色变量
```css
:root {
  --primary: #3b82f6;
  --success: #22c55e;
  --warning: #f59e0b;
  --danger: #ef4444;
  --background: #0f172a;
  --card: #1e293b;
}
```

### 移动端颜色
```typescript
const colors = {
  primary: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  background: '#0f172a',
  card: '#1e293b',
};
```

---

## 已完成示例

✅ **Web Affiliate 页面**: `frontend/src/app/affiliate/page.tsx`
✅ **移动端 Affiliate 页面**: `mobile/src/app/affiliate.tsx`

可以参考这两个示例来完成其他页面。
