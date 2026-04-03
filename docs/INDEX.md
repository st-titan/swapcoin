# SwapCoin 文档索引

## 📚 文档导航

### 🚀 开始

| 文档 | 说明 |
|------|------|
| [README.md](README.md) | 项目概览和快速开始 |
| [QUICKSTART.md](../QUICKSTART.md) | 快速启动指南 |
| [PROJECT_COMPLETE.md](../PROJECT_COMPLETE.md) | 完整项目总结 |

---

### 📖 核心设计文档

#### 需求与架构
| 文档 | 说明 |
|------|------|
| [01-requirements-analysis.md](01-requirements-analysis.md) | 竞品分析、功能需求 |
| [02-technology-stack.md](02-technology-stack.md) | 技术栈选型 |
| [03-system-architecture.md](03-system-architecture.md) | 系统架构设计 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 完整架构图 |
| [mermaid-diagrams.md](mermaid-diagrams.md) | 可渲染架构图 |

#### AI 智能体
| 文档 | 说明 |
|------|------|
| [04-ai-agent-interface.md](04-ai-agent-interface.md) | OpenClaw/ZeroClaw 集成 |

#### 后端实现
| 文档 | 说明 |
|------|------|
| [05-backend-summary.md](05-backend-summary.md) | Rust 后端实现要点 |

---

### 🔒 混币隐私保护（重点功能）

| 文档 | 说明 |
|------|------|
| [07-mixing-service.md](07-mixing-service.md) | 三种混币协议完整实现 |
| [08-mixing-integration.md](08-mixing-integration.md) | 混币与交换服务集成 |
| [ARCHITECTURE_WITH_MIXING.md](ARCHITECTURE_WITH_MIXING.md) | 含混币的完整架构图 |
| [MIXING_README.md](MIXING_README.md) | 混币快速使用指南 |

---

## 🗂️ 文档结构

```
docs/
├── README.md                          # 项目概览
├── INDEX.md                           # 本文档（导航）
│
├── 01-requirements-analysis.md        # 需求分析
├── 02-technology-stack.md             # 技术栈
├── 03-system-architecture.md          # 系统架构
├── 04-ai-agent-interface.md           # AI 接口
├── 05-backend-summary.md              # 后端实现
│
├── 07-mixing-service.md               # 混币服务设计
├── 08-mixing-integration.md           # 混币集成
│
├── ARCHITECTURE.md                    # 架构总览
├── ARCHITECTURE_WITH_MIXING.md        # 混币架构
├── MIXING_README.md                   # 混币指南
├── mermaid-diagrams.md                # 架构图表
│
└── INDEX.md                           # 文档索引

```

---

## 📋 阅读顺序建议

### 初次了解项目
1. [README.md](README.md) - 项目概览
2. [ARCHITECTURE.md](ARCHITECTURE.md) - 整体架构
3. [PROJECT_COMPLETE.md](../PROJECT_COMPLETE.md) - 完整总结

### 深入了解混币功能
1. [MIXING_README.md](MIXING_README.md) - 混币快速指南
2. [07-mixing-service.md](07-mixing-service.md) - 协议实现
3. [08-mixing-integration.md](08-mixing-integration.md) - 集成方案
4. [ARCHITECTURE_WITH_MIXING.md](ARCHITECTURE_WITH_MIXING.md) - 架构图

### 开发实现
1. [02-technology-stack.md](02-technology-stack.md) - 技术选型
2. [03-system-architecture.md](03-system-architecture.md) - 架构细节
3. [05-backend-summary.md](05-backend-summary.md) - 后端实现
4. [04-ai-agent-interface.md](04-ai-agent-interface.md) - AI 集成

### 部署运维
1. [QUICKSTART.md](../QUICKSTART.md) - 快速启动
2. [../docker-compose.yml](../docker-compose.yml) - 本地环境
3. [../Makefile](../Makefile) - 开发命令

---

## 🔍 关键主题速查

### 混币隐私保护
- 三种协议: Tornado Cash, CoinJoin, CoinParty
- 三种级别: Standard, Enhanced, Maximum
- 实现文档: [07-mixing-service.md](07-mixing-service.md)

### AI 智能体
- OpenClaw 集成: [04-ai-agent-interface.md](04-ai-agent-interface.md)
- MCP 协议: [04-ai-agent-interface.md](04-ai-agent-interface.md)
- 对话示例: [04-ai-agent-interface.md](04-ai-agent-interface.md)

### 系统架构
- 微服务设计: [03-system-architecture.md](03-system-architecture.md)
- 数据库设计: [03-system-architecture.md](03-system-architecture.md)
- API 设计: [03-system-architecture.md](03-system-architecture.md)

### 技术栈
- 后端: Rust + Axum + SQLx
- 前端: Next.js + Tailwind CSS
- 区块链: ethers-rs + solana-client
- 混币: bellman + threshold-crypto

---

## 📊 文档统计

| 类别 | 文档数 | 总页数(估算) |
|------|--------|-------------|
| 核心设计 | 5 | 80+ |
| 混币功能 | 4 | 60+ |
| 架构图表 | 3 | 40+ |
| 总计 | 12 | 180+ |

---

## 💡 提示

- 所有文档使用 Markdown 格式，可用任何 Markdown 阅读器打开
- 代码示例使用 Rust/TypeScript，可直接用于开发
- 架构图使用 Mermaid 语法，可在支持 Mermaid 的编辑器中渲染
- 文档会随项目开发持续更新

---

**最后更新**: 2026-03-04

**文档版本**: v1.0
