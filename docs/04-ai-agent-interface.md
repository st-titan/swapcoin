# SwapCoin AI 智能体接口设计

## 一、总体架构

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                              AI 智能体生态层                                          │
│                                                                                       │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐          │
│  │    OpenClaw Agent   │  │   ZeroClaw Agent    │  │    Custom Agents    │          │
│  │    (Mac Mini/PC)    │  │    (轻量级/嵌入式)   │  │    (其他平台)       │          │
│  └──────────┬──────────┘  └──────────┬──────────┘  └──────────┬──────────┘          │
│             │                        │                        │                      │
│             │    MCP Protocol        │    MCP Protocol        │    REST/WebSocket    │
│             │    (Model Context      │    (Model Context      │                      │
│             │     Protocol)          │     Protocol)          │                      │
│             │                        │                        │                      │
│             └────────────────────────┼────────────────────────┘                      │
│                                      │                                                │
│                                      ▼                                                │
│  ┌─────────────────────────────────────────────────────────────────────────────┐     │
│  │                     SwapCoin MCP Server                                     │     │
│  │                                                                             │     │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │     │
│  │  │   Resource   │  │    Tool      │  │   Prompt     │  │   Sampling   │    │     │
│  │  │   Handler    │  │   Handler    │  │   Handler    │  │   Handler    │    │     │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │     │
│  │                                                                             │     │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │     │
│  │  │   Intent     │  │   Context    │  │   Safety     │  │   Session    │    │     │
│  │  │   Parser     │  │   Manager    │  │   Guard      │  │   Manager    │    │     │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │     │
│  │                                                                             │     │
│  └──────────────────────────────────────┬──────────────────────────────────────┘     │
│                                         │                                             │
└─────────────────────────────────────────┼─────────────────────────────────────────────┘
                                          │
                                          ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                              SwapCoin 核心服务层                                      │
│                                                                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │  Swap API   │  │ Pricing API │  │  Wallet API │  │  User API   │  │ Analytics  │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘  │
│                                                                                       │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 二、MCP (Model Context Protocol) 协议实现

### 2.1 MCP Server 架构 (Rust 实现)

```rust
// mcp-server/src/main.rs
use mcp_sdk::server::{Server, ServerConfig};
use mcp_sdk::types::{Tool, Resource, Prompt, CallToolRequest};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let config = ServerConfig {
        name: "swapcoin-mcp-server".to_string(),
        version: "1.0.0".to_string(),
        instructions: Some(SWAPCOIN_INSTRUCTIONS.to_string()),
    };
    
    let mut server = Server::new(config);
    
    // 注册工具
    server.register_tool(get_quote_tool());
    server.register_tool(create_swap_tool());
    server.register_tool(get_order_status_tool());
    server.register_tool(list_supported_currencies_tool());
    server.register_tool(get_wallet_balance_tool());
    server.register_tool(estimate_gas_tool());
    
    // 注册资源
    server.register_resource(supported_currencies_resource());
    server.register_resource(exchange_rates_resource());
    server.register_resource(user_orders_resource());
    
    // 注册提示模板
    server.register_prompt(swap_prompt_template());
    server.register_prompt(market_analysis_prompt());
    
    server.run().await
}

const SWAPCOIN_INSTRUCTIONS: &str = r#"
# SwapCoin MCP Server

You are an AI assistant for SwapCoin, a decentralized cryptocurrency exchange platform.

## Your Capabilities
- Get real-time cryptocurrency exchange quotes
- Create and manage swap orders
- Check order status and history
- List supported currencies and networks
- Get wallet balances
- Estimate transaction fees

## Safety Guidelines
- ALWAYS confirm high-value transactions (> $1000) with the user
- NEVER share private keys or seed phrases
- ALWAYS verify addresses before executing transactions
- Provide clear fee breakdowns before order creation

## Common Workflows
1. "Get me a quote for swapping 1 ETH to BTC" → get_quote → (confirm) → create_swap
2. "What's the status of my order?" → get_order_status
3. "Show me supported currencies" → list_supported_currencies
"#;
```

### 2.2 工具定义 (Tools)

```rust
// mcp-server/src/tools/mod.rs

use mcp_sdk::types::{Tool, ToolInputSchema};
use serde_json::json;

/// 获取实时报价工具
fn get_quote_tool() -> Tool {
    Tool {
        name: "get_swap_quote".to_string(),
        description: "Get a real-time quote for swapping cryptocurrencies. Returns the estimated amount you'll receive, fees, and validity period.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "from_currency": {
                    "type": "string",
                    "description": "Source currency symbol (e.g., 'ETH', 'BTC', 'USDT')"
                },
                "from_network": {
                    "type": "string",
                    "description": "Source blockchain network (e.g., 'ethereum', 'bitcoin', 'bsc')"
                },
                "to_currency": {
                    "type": "string",
                    "description": "Target currency symbol (e.g., 'BTC', 'ETH', 'USDC')"
                },
                "to_network": {
                    "type": "string",
                    "description": "Target blockchain network"
                },
                "amount": {
                    "type": "string",
                    "description": "Amount to swap in source currency"
                },
                "amount_type": {
                    "type": "string",
                    "enum": ["send", "receive"],
                    "description": "Whether amount is what you send or want to receive"
                }
            })),
            required: Some(vec![
                "from_currency".to_string(),
                "to_currency".to_string(),
                "amount".to_string(),
            ]),
        },
    }
}

/// 创建交换订单工具
fn create_swap_tool() -> Tool {
    Tool {
        name: "create_swap_order".to_string(),
        description: "Create a new cryptocurrency swap order. This will generate a deposit address where you need to send funds.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "from_currency": {
                    "type": "string",
                    "description": "Source currency symbol"
                },
                "from_network": {
                    "type": "string", 
                    "description": "Source blockchain network"
                },
                "to_currency": {
                    "type": "string",
                    "description": "Target currency symbol"
                },
                "to_network": {
                    "type": "string",
                    "description": "Target blockchain network"
                },
                "from_amount": {
                    "type": "string",
                    "description": "Amount to send"
                },
                "recipient_address": {
                    "type": "string",
                    "description": "Your wallet address to receive the swapped currency"
                },
                "refund_address": {
                    "type": "string",
                    "description": "Optional: Address for refunds if swap fails"
                },
                "user_id": {
                    "type": "string",
                    "description": "Optional: User identifier for tracking"
                },
                "confirm_before_create": {
                    "type": "boolean",
                    "description": "Whether to require explicit confirmation",
                    "default": true
                }
            })),
            required: Some(vec![
                "from_currency".to_string(),
                "to_currency".to_string(),
                "from_amount".to_string(),
                "recipient_address".to_string(),
            ]),
        },
    }
}

/// 获取订单状态工具
fn get_order_status_tool() -> Tool {
    Tool {
        name: "get_order_status".to_string(),
        description: "Check the current status of a swap order. Use this to track progress from deposit to completion.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "order_id": {
                    "type": "string",
                    "description": "The order ID returned when creating the swap"
                }
            })),
            required: Some(vec!["order_id".to_string()]),
        },
    }
}

/// 列出支持的币种工具
fn list_supported_currencies_tool() -> Tool {
    Tool {
        name: "list_supported_currencies".to_string(),
        description: "Get a list of all supported cryptocurrencies and their networks.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "filter": {
                    "type": "string",
                    "enum": ["all", "popular", "stablecoins", "layer2"],
                    "description": "Filter currencies by category",
                    "default": "all"
                }
            })),
            required: None,
        },
    }
}

/// 获取钱包余额工具
fn get_wallet_balance_tool() -> Tool {
    Tool {
        name: "get_wallet_balance".to_string(),
        description: "Get the balance of a specific wallet address across supported currencies.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "address": {
                    "type": "string",
                    "description": "Wallet address to check"
                },
                "network": {
                    "type": "string",
                    "description": "Blockchain network",
                    "default": "ethereum"
                }
            })),
            required: Some(vec!["address".to_string()]),
        },
    }
}

/// 估算 Gas 费用工具
fn estimate_gas_tool() -> Tool {
    Tool {
        name: "estimate_gas".to_string(),
        description: "Estimate the gas/network fee for a transaction on a specific network.".to_string(),
        input_schema: ToolInputSchema {
            schema_type: "object".to_string(),
            properties: Some(json!({
                "network": {
                    "type": "string",
                    "description": "Blockchain network (ethereum, bsc, polygon, etc.)"
                },
                "transaction_type": {
                    "type": "string",
                    "enum": ["swap", "transfer", "bridge"],
                    "description": "Type of transaction"
                }
            })),
            required: Some(vec!["network".to_string()]),
        },
    }
}
```

### 2.3 工具实现

```rust
// mcp-server/src/tools/handlers.rs

use mcp_sdk::types::CallToolRequest;
use serde_json::Value;
use swapcoin_client::SwapCoinClient;

pub async fn handle_get_quote(
    client: &SwapCoinClient,
    request: CallToolRequest,
) -> Result<Value, anyhow::Error> {
    let args = request.arguments.ok_or_else(|| anyhow!("Missing arguments"))?;
    
    let from_currency = args.get("from_currency").and_then(|v| v.as_str())
        .ok_or_else(|| anyhow!("Missing from_currency"))?;
    let from_network = args.get("from_network").and_then(|v| v.as_str())
        .unwrap_or(from_currency.to_lowercase().as_str());
    let to_currency = args.get("to_currency").and_then(|v| v.as_str())
        .ok_or_else(|| anyhow!("Missing to_currency"))?;
    let to_network = args.get("to_network").and_then(|v| v.as_str())
        .unwrap_or(to_currency.to_lowercase().as_str());
    let amount = args.get("amount").and_then(|v| v.as_str())
        .ok_or_else(|| anyhow!("Missing amount"))?;
    
    let quote = client
        .get_quote(from_currency, from_network, to_currency, to_network, amount)
        .await?;
    
    Ok(json!({
        "content": [{
            "type": "text",
            "text": format!(
                "💱 **Swap Quote**\n\n{} {} → {} {}\n\n📊 **Rate**: 1 {} = {} {}\n💰 **You Send**: {} {}\n🎯 **You Receive**: {} {}\n\n💵 **Fees**:\n- Service Fee: {}\n- Network Fee: {}\n\n⏱️ **Valid Until**: {}\n⏱️ **Estimated Time**: {} minutes",
                quote.from_amount, quote.from_currency,
                quote.to_amount, quote.to_currency,
                quote.from_currency, quote.rate, quote.to_currency,
                quote.from_amount, quote.from_currency,
                quote.to_amount, quote.to_currency,
                quote.service_fee, quote.network_fee,
                quote.valid_until, quote.estimated_time_minutes
            )
        }],
        "isError": false,
        "data": {
            "quote_id": quote.id,
            "from_currency": quote.from_currency,
            "to_currency": quote.to_currency,
            "from_amount": quote.from_amount,
            "to_amount": quote.to_amount,
            "rate": quote.rate,
            "service_fee": quote.service_fee,
            "network_fee": quote.network_fee,
            "valid_until": quote.valid_until,
        }
    }))
}

pub async fn handle_create_swap(
    client: &SwapCoinClient,
    request: CallToolRequest,
) -> Result<Value, anyhow::Error> {
    let args = request.arguments.ok_or_else(|| anyhow!("Missing arguments"))?;
    
    let create_request = CreateSwapRequest {
        from_currency: get_required_string(&args, "from_currency")?,
        from_network: get_optional_string(&args, "from_network")
            .unwrap_or_else(|| args.get("from_currency").unwrap().as_str().unwrap().to_lowercase()),
        to_currency: get_required_string(&args, "to_currency")?,
        to_network: get_optional_string(&args, "to_network")
            .unwrap_or_else(|| args.get("to_currency").unwrap().as_str().unwrap().to_lowercase()),
        from_amount: get_required_string(&args, "from_amount")?,
        recipient_address: get_required_string(&args, "recipient_address")?,
        refund_address: get_optional_string(&args, "refund_address"),
        user_id: get_optional_string(&args, "user_id"),
    };
    
    // 安全检查：高价值交易确认
    let amount: f64 = create_request.from_amount.parse()?;
    let confirm = args.get("confirm_before_create").and_then(|v| v.as_bool()).unwrap_or(true);
    
    if amount > 1000.0 && confirm {
        return Ok(json!({
            "content": [{
                "type": "text",
                "text": format!(
                    "⚠️ **High Value Transaction Confirmation Required**\n\nYou are about to create a swap order for **{} {}**.\n\nPlease confirm:\n- Send: {} {} ({} network)\n- Receive: {} ({} network)\n- Recipient: {}\n\nReply with 'confirm' to proceed or 'cancel' to abort.",
                    create_request.from_amount, create_request.from_currency,
                    create_request.from_amount, create_request.from_currency, create_request.from_network,
                    create_request.to_currency, create_request.to_network,
                    create_request.recipient_address
                )
            }],
            "isError": false,
            "requiresConfirmation": true,
            "confirmationId": format!("swap_{}_{}", create_request.from_currency, create_request.to_currency),
        }));
    }
    
    let order = client.create_swap(create_request).await?;
    
    Ok(json!({
        "content": [{
            "type": "text",
            "text": format!(
                "✅ **Swap Order Created Successfully!**\n\n📋 **Order ID**: `{}`\n\n💰 **Send**: {} {}\n📍 **Deposit Address**: `{}`\n⛓️ **Network**: {}\n\n🎯 **Receive**: {} {}\n📍 **Recipient**: `{}`\n⛓️ **Network**: {}\n\n⏱️ **Expires At**: {}\n\n⚠️ **Important**: Send exactly **{} {}** to the deposit address above. Sending a different amount may require manual processing.\n\n📊 Track your order status with order ID: `{}`",
                order.order_id,
                order.from_amount, order.from_currency,
                order.deposit_address, order.from_network,
                order.to_amount, order.to_currency,
                order.recipient_address, order.to_network,
                order.expires_at,
                order.from_amount, order.from_currency,
                order.order_id
            )
        }],
        "isError": false,
        "data": {
            "order_id": order.order_id,
            "status": order.status,
            "deposit_address": order.deposit_address,
            "expires_at": order.expires_at,
            "qr_code": format!("https://api.swapcoin.io/qr/{}" , order.deposit_address),
        }
    }))
}

pub async fn handle_get_order_status(
    client: &SwapCoinClient,
    request: CallToolRequest,
) -> Result<Value, anyhow::Error> {
    let args = request.arguments.ok_or_else(|| anyhow!("Missing arguments"))?;
    let order_id = get_required_string(&args, "order_id")?;
    
    let order = client.get_order(&order_id).await?;
    
    let status_emoji = match order.status.as_str() {
        "CREATED" => "🆕",
        "PENDING_PAYMENT" => "⏳",
        "DEPOSIT_CONFIRMED" => "✅",
        "SWAPPING" => "🔄",
        "SENDING" => "📤",
        "COMPLETED" => "🎉",
        "EXPIRED" => "⏰",
        "REFUNDED" => "↩️",
        _ => "❓",
    };
    
    let mut text = format!(
        "{} **Order Status**: {}\n\n📋 **Order ID**: `{}`\n💱 **Swap**: {} {} → {} {}\n📊 **Status**: {}\n",
        status_emoji, order.status,
        order.order_id,
        order.from_amount, order.from_currency,
        order.to_amount, order.to_currency,
        order.status
    );
    
    if let Some(tx_hash) = &order.deposit_tx_hash {
        text.push_str(&format!("\n📥 **Deposit TX**: `{}`", tx_hash));
    }
    if let Some(tx_hash) = &order.payout_tx_hash {
        text.push_str(&format!("\n📤 **Payout TX**: `{}`", tx_hash));
    }
    if let Some(confirmations) = order.deposit_confirmations {
        text.push_str(&format!("\n✅ **Confirmations**: {}/3", confirmations));
    }
    
    Ok(json!({
        "content": [{"type": "text", "text": text}],
        "isError": false,
        "data": order,
    }))
}
```

---

## 三、OpenClaw 集成配置

### 3.1 OpenClaw 配置

```json
// ~/.openclaw/config.json
{
  "mcpServers": {
    "swapcoin": {
      "command": "/usr/local/bin/swapcoin-mcp-server",
      "args": [],
      "env": {
        "SWAPCOIN_API_KEY": "${SWAPCOIN_API_KEY}",
        "SWAPCOIN_API_URL": "https://api.swapcoin.io",
        "LOG_LEVEL": "info"
      },
      "disabled": false,
      "autoApprove": [
        "get_swap_quote",
        "list_supported_currencies",
        "get_wallet_balance",
        "estimate_gas"
      ],
      "requireConfirmation": [
        "create_swap_order"
      ]
    }
  },
  "globalSettings": {
    "defaultModel": "claude-sonnet-4-20250514",
    "cryptoSafetyLevel": "high"
  }
}
```

### 3.2 OpenClaw Skill 定义

```markdown
<!-- ~/.openclaw/skills/swapcoin.md -->
---
name: swapcoin
description: Cryptocurrency swapping through SwapCoin platform
version: 1.0.0
author: swapcoin
tags: [crypto, defi, trading]
---

# SwapCoin Skill

This skill enables AI agents to perform cryptocurrency swaps through the SwapCoin platform.

## When to Use

Use this skill when the user wants to:
- Exchange one cryptocurrency for another
- Get price quotes for crypto swaps
- Check status of existing swap orders
- List supported currencies
- Get wallet balances

## Workflows

### Getting a Quote

User: "How much BTC can I get for 1 ETH?"

Actions:
1. Call `get_swap_quote` with:
   - from_currency: "ETH"
   - to_currency: "BTC"
   - amount: "1"
   - amount_type: "send"

### Creating a Swap

User: "Swap 0.5 ETH on Ethereum to USDC on Arbitrum"

Actions:
1. First get a quote with `get_swap_quote`
2. Ask for recipient address if not provided
3. Confirm details with user
4. Call `create_swap_order` with confirmed parameters
5. Provide deposit instructions to user

### Checking Order Status

User: "What's the status of my swap?"

Actions:
1. Check conversation history for recent order_id
2. If found, call `get_order_status` with that order_id
3. If not found, ask user for order ID

## Safety Rules

- ALWAYS verify recipient addresses before creating orders
- ALWAYS confirm high-value transactions (> $1000) with explicit user approval
- NEVER proceed with swaps if user seems uncertain
- ALWAYS provide clear fee breakdowns
- WARN users about irreversible blockchain transactions
```

---

## 四、ZeroClaw 集成配置

### 4.1 ZeroClaw 轻量级配置

```rust
// zerocaw-skill/src/main.rs
// ZeroClaw 使用 Rust 实现，二进制仅 3.4MB，启动时间 <10ms

use zeroclaw_sdk::{Agent, Skill};

#[tokio::main]
async fn main() {
    let agent = Agent::new()
        .with_skill(SwapCoinSkill::new(SkillConfig {
            api_url: "https://api.swapcoin.io".to_string(),
            api_key: std::env::var("SWAPCOIN_API_KEY").expect("API key required"),
            safety_mode: SafetyMode::Strict,
        }))
        .build();
    
    agent.run().await;
}

struct SwapCoinSkill {
    client: SwapCoinClient,
    config: SkillConfig,
}

#[async_trait]
impl Skill for SwapCoinSkill {
    fn name(&self) -> &str {
        "swapcoin"
    }
    
    async fn handle_intent(&self, intent: Intent, context: Context) -> Result<Response> {
        match intent.action {
            "swap" | "exchange" | "convert" => {
                self.handle_swap_intent(intent, context).await
            }
            "quote" | "price" | "rate" => {
                self.handle_quote_intent(intent, context).await
            }
            "status" | "check" => {
                self.handle_status_intent(intent, context).await
            }
            _ => Ok(Response::unknown_intent()),
        }
    }
}

impl SwapCoinSkill {
    async fn handle_swap_intent(&self, intent: Intent, _ctx: Context) -> Result<Response> {
        // 解析实体
        let from_currency = intent.entity("from_currency");
        let to_currency = intent.entity("to_currency");
        let amount = intent.entity("amount");
        
        if from_currency.is_none() || to_currency.is_none() {
            return Ok(Response::ask("Which currencies would you like to swap?"));
        }
        
        // 获取报价
        let quote = self.client.get_quote(GetQuoteRequest {
            from_currency: from_currency.unwrap(),
            to_currency: to_currency.unwrap(),
            amount: amount.unwrap_or_else(|| "1".to_string()),
        }).await?;
        
        // 严格模式：必须确认
        if self.config.safety_mode == SafetyMode::Strict {
            return Ok(Response::confirm(ConfirmationRequest {
                message: format!(
                    "Swap {} {} → {} {}?",
                    quote.from_amount, quote.from_currency,
                    quote.to_amount, quote.to_currency
                ),
                action: "create_swap",
                params: serde_json::to_value(&quote)?,
            }));
        }
        
        // 创建订单
        let order = self.client.create_swap(quote.into()).await?;
        
        Ok(Response::success(format!(
            "Order created! Send {} to {}",
            order.from_amount, order.deposit_address
        )))
    }
}
```

### 4.2 ZeroClaw 配置

```toml
# ~/.zeroclaw/skills/swapcoin.toml
[skill]
name = "swapcoin"
version = "1.0.0"
trigger_words = ["swap", "exchange", "convert", "trade", " btc", " eth", "crypto"]

[config]
api_url = "https://api.swapcoin.io"
safety_mode = "strict"  # strict | normal | relaxed
max_swap_amount_usd = 10000
require_confirmation_above = 100

[triggers]
quote = ["how much", "quote", "price", "rate", "worth"]
swap = ["swap", "exchange", "convert", "trade", "buy", "sell"]
status = ["status", "track", "where is", "check"]
balance = ["balance", "how much do i have"]

[responses]
swap_created = "✅ Swap order created! Order ID: {order_id}\nSend {amount} {currency} to:\n{address}"
quote_template = "💱 {from_amount} {from} ≈ {to_amount} {to}\nRate: 1 {from} = {rate} {to}"
```

---

## 五、自然语言处理设计

### 5.1 意图识别

```rust
// ai-agent-service/src/nlp/intent.rs

#[derive(Debug, Clone, PartialEq)]
pub enum Intent {
    GetQuote {
        from: Option<String>,
        to: Option<String>,
        amount: Option<String>,
    },
    CreateSwap {
        from: String,
        to: String,
        amount: String,
        recipient: Option<String>,
    },
    GetOrderStatus {
        order_id: Option<String>,
    },
    ListCurrencies {
        filter: Option<String>,
    },
    GetBalance {
        address: String,
        network: Option<String>,
    },
    Help,
    Unknown(String),
}

pub struct IntentParser;

impl IntentParser {
    pub fn parse(input: &str) -> Intent {
        let lower = input.to_lowercase();
        
        // 匹配 "swap X Y to Z" 或 "exchange A for B"
        let swap_regex = Regex::new(
            r"(?i)(swap|exchange|convert|trade)\s+(\d+\.?\d*)?\s*(\w+)\s+(to|for|into)\s+(\w+)"
        ).unwrap();
        
        if let Some(caps) = swap_regex.captures(&lower) {
            let amount = caps.get(2).map(|m| m.as_str().to_string())
                .unwrap_or_else(|| "1".to_string());
            let from = caps.get(3).map(|m| m.as_str().to_uppercase()).unwrap();
            let to = caps.get(5).map(|m| m.as_str().to_uppercase()).unwrap();
            
            return Intent::CreateSwap {
                from,
                to,
                amount,
                recipient: None,
            };
        }
        
        // 匹配 "how much X for Y" 或 "quote"
        let quote_regex = Regex::new(
            r"(?i)(how much|what's|quote|price|rate).*?(\w+).*?(?:for|to|in|\?)?\s*(\w+)"
        ).unwrap();
        
        if let Some(caps) = quote_regex.captures(&lower) {
            return Intent::GetQuote {
                from: caps.get(2).map(|m| m.as_str().to_uppercase()),
                to: caps.get(3).map(|m| m.as_str().to_uppercase()),
                amount: extract_amount(&lower),
            };
        }
        
        // 匹配状态查询
        if lower.contains("status") || lower.contains("where") || lower.contains("track") {
            let order_id_regex = Regex::new(r"[A-Z0-9]{10,}").unwrap();
            let order_id = order_id_regex.find(&input).map(|m| m.as_str().to_string());
            return Intent::GetOrderStatus { order_id };
        }
        
        // 匹配帮助
        if lower.contains("help") || lower.starts_with("what can you") {
            return Intent::Help;
        }
        
        Intent::Unknown(input.to_string())
    }
}

// 示例
// "Swap 1.5 ETH to BTC" -> CreateSwap { from: "ETH", to: "BTC", amount: "1.5" }
// "How much BTC can I get for 2 ETH?" -> GetQuote { from: "ETH", to: "BTC", amount: "2" }
// "What's the status of order ABC123XYZ?" -> GetOrderStatus { order_id: "ABC123XYZ" }
```

### 5.2 对话管理

```rust
// ai-agent-service/src/dialog/manager.rs

pub struct DialogManager {
    sessions: DashMap<String, DialogSession>,
    swapcoin_client: Arc<SwapCoinClient>,
}

pub struct DialogSession {
    pub session_id: String,
    pub user_id: Option<String>,
    pub context: DialogContext,
    pub history: Vec<Message>,
    pub pending_action: Option<PendingAction>,
    pub created_at: Instant,
}

pub struct DialogContext {
    pub last_intent: Option<Intent>,
    pub last_quote: Option<Quote>,
    pub last_order_id: Option<String>,
    pub preferred_currencies: Vec<String>,
    pub default_wallet_address: Option<String>,
}

impl DialogManager {
    pub async fn process_message(&self, session_id: &str, message: &str) -> Result<String> {
        let mut session = self.sessions
            .entry(session_id.to_string())
            .or_insert_with(|| DialogSession::new(session_id));
        
        // 检查是否有待确认的操作
        if let Some(pending) = &session.pending_action {
            if let Some(response) = self.handle_confirmation(&mut session, message).await? {
                return Ok(response);
            }
        }
        
        // 解析意图
        let intent = IntentParser::parse(message);
        session.context.last_intent = Some(intent.clone());
        
        // 执行意图
        let response = match intent {
            Intent::GetQuote { from, to, amount } => {
                self.handle_get_quote(&session, from, to, amount).await?
            }
            Intent::CreateSwap { from, to, amount, recipient } => {
                self.handle_create_swap(&mut session, from, to, amount, recipient).await?
            }
            Intent::GetOrderStatus { order_id } => {
                self.handle_get_status(&session, order_id).await?
            }
            Intent::Help => self.handle_help(),
            Intent::Unknown(text) => {
                format!("I'm not sure what you mean by '{}'\. Try asking for a quote like: 'How much BTC for 1 ETH?'", text)
            }
            _ => "I understand your intent but that feature isn't implemented yet.".to_string(),
        };
        
        // 保存历史
        session.history.push(Message::user(message));
        session.history.push(Message::assistant(&response));
        
        Ok(response)
    }
    
    async fn handle_create_swap(
        &self,
        session: &mut DialogSession,
        from: String,
        to: String,
        amount: String,
        recipient: Option<String>,
    ) -> Result<String> {
        // 先获取报价
        let quote = self.swapcoin_client.get_quote(&from, &to, &amount).await?;
        session.context.last_quote = Some(quote.clone());
        
        // 检查是否需要更多信息
        let recipient = match recipient {
            Some(addr) => addr,
            None => {
                // 询问接收地址
                session.pending_action = Some(PendingAction::AwaitingRecipient {
                    quote: quote.clone(),
                });
                return Ok(format!(
                    "Got it! Swapping {} {} → {} {}\n\nWhat {} address should I send the funds to?",
                    quote.from_amount, from,
                    quote.to_amount, to,
                    to
                ));
            }
        };
        
        // 高价值交易需要确认
        let amount_f64: f64 = amount.parse()?;
        if amount_f64 > 1000.0 {
            session.pending_action = Some(PendingAction::ConfirmationRequired {
                action: "create_swap".to_string(),
                params: serde_json::json!({
                    "from": from,
                    "to": to,
                    "amount": amount,
                    "recipient": recipient,
                }),
            });
            return Ok(format!(
                "⚠️ **Please Confirm High-Value Transaction**\n\nYou are about to swap **{} {}** (≈ $1000+) to {}\n\nRecipient: {}\n\nType 'confirm' to proceed or 'cancel' to abort.",
                amount, from, to, recipient
            ));
        }
        
        // 创建订单
        let order = self.swapcoin_client.create_swap(CreateSwapRequest {
            from_currency: from,
            to_currency: to,
            from_amount: amount,
            recipient_address: recipient,
            ..Default::default()
        }).await?;
        
        session.context.last_order_id = Some(order.order_id.clone());
        
        Ok(format!(
            "✅ **Order Created!**\n\n📋 Order ID: `{}`\n💰 Send: {} {}\n📍 Deposit Address: `{}`\n\n⏱️ Expires in 30 minutes\n\nTrack with: 'status {}'",
            order.order_id, order.from_amount, order.from_currency,
            order.deposit_address, order.order_id
        ))
    }
}
```

---

## 六、安全与风控

### 6.1 安全检查清单

```rust
// ai-agent-service/src/safety/guard.rs

pub struct SafetyGuard;

impl SafetyGuard {
    /// 预执行检查
    pub fn preflight_check(action: &str, params: &Value) -> Result<(), SafetyError> {
        match action {
            "create_swap" => {
                // 检查金额
                let amount = params["amount"].as_str()
                    .ok_or(SafetyError::InvalidParams)?;
                let amount_f64: f64 = amount.parse()
                    .map_err(|_| SafetyError::InvalidAmount)?;
                
                // 最大限额
                if amount_f64 > 100_000.0 {
                    return Err(SafetyError::AmountTooHigh);
                }
                
                // 检查地址
                let address = params["recipient_address"].as_str()
                    .ok_or(SafetyError::MissingAddress)?;
                if !Self::validate_address(address, &params["to_currency"].as_str().unwrap_or("")) {
                    return Err(SafetyError::InvalidAddress);
                }
                
                // 检查是否为已知诈骗地址
                if Self::is_blacklisted(address) {
                    return Err(SafetyError::BlacklistedAddress);
                }
                
                Ok(())
            }
            _ => Ok(()),
        }
    }
    
    /// 确认消息生成
    pub fn generate_confirmation(action: &str, params: &Value) -> String {
        match action {
            "create_swap" => {
                format!(
                    "⚠️ **Action Requires Confirmation**\n\nYou are about to:\n- Swap {} {} for {}\n- Send to: {}\n\nThis action is irreversible.\n\nType 'CONFIRM' to proceed.",
                    params["amount"].as_str().unwrap_or("?"),
                    params["from_currency"].as_str().unwrap_or("?"),
                    params["to_currency"].as_str().unwrap_or("?"),
                    params["recipient_address"].as_str().unwrap_or("?")
                )
            }
            _ => "Please confirm this action.".to_string(),
        }
    }
    
    fn validate_address(address: &str, currency: &str) -> bool {
        match currency.to_uppercase().as_str() {
            "ETH" | "USDC" | "USDT" => address.starts_with("0x") && address.len() == 42,
            "BTC" => {
                // Bech32 或 Base58 检查
                address.starts_with("1") || address.starts_with("3") || address.starts_with("bc1")
            }
            "SOL" => address.len() == 32 || address.len() == 44,
            _ => !address.is_empty(),
        }
    }
    
    fn is_blacklisted(address: &str) -> bool {
        // 检查已知诈骗地址数据库
        BLACKLISTED_ADDRESSES.contains(&address.to_lowercase())
    }
}

static BLACKLISTED_ADDRESSES: &[&str] = &[
    "0x0000000000000000000000000000000000000000",
    // 更多已知的恶意地址...
];

#[derive(Debug)]
pub enum SafetyError {
    InvalidParams,
    InvalidAmount,
    AmountTooHigh,
    MissingAddress,
    InvalidAddress,
    BlacklistedAddress,
}
```

---

## 七、部署与运行

### 7.1 Docker 配置

```dockerfile
# ai-agents/mcp-server/Dockerfile
FROM rust:1.75-alpine AS builder

RUN apk add --no-cache musl-dev openssl-dev pkgconfig

WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src

RUN cargo build --release --target x86_64-unknown-linux-musl

# 运行阶段 - 最小化镜像
FROM scratch

COPY --from=builder /app/target/x86_64-unknown-linux-musl/release/swapcoin-mcp-server /swapcoin-mcp-server

EXPOSE 3000

ENTRYPOINT ["/swapcoin-mcp-server"]
```

### 7.2 docker-compose 配置

```yaml
# ai-agents/docker-compose.yml
version: '3.8'

services:
  mcp-server:
    build: ./mcp-server
    ports:
      - "3000:3000"
    environment:
      - SWAPCOIN_API_URL=${SWAPCOIN_API_URL}
      - SWAPCOIN_API_KEY=${SWAPCOIN_API_KEY}
      - REDIS_URL=redis://redis:6379
      - LOG_LEVEL=info
    networks:
      - swapcoin-network
    restart: unless-stopped
    
  ai-agent-service:
    build: ./ai-agent-service
    ports:
      - "3001:3001"
    environment:
      - MCP_SERVER_URL=http://mcp-server:3000
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    depends_on:
      - mcp-server
      - redis
    networks:
      - swapcoin-network
    restart: unless-stopped
    
  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data
    networks:
      - swapcoin-network
    restart: unless-stopped

volumes:
  redis-data:

networks:
  swapcoin-network:
    external: true
```

---

## 八、使用示例

### 8.1 OpenClaw 对话示例

```
User: Hey, can you help me swap some crypto?

OpenClaw: I can help you swap cryptocurrencies through SwapCoin! Here are some things I can do:

💱 Get price quotes - "How much BTC for 1 ETH?"
🔄 Create swap orders - "Swap 0.5 ETH to USDC"
📊 Check order status - "What's the status of order ABC123?"
💰 Check wallet balances

What would you like to do?

---

User: How much BTC can I get for 2 ETH?

OpenClaw: [Calling get_swap_quote tool...]

💱 **Swap Quote**

2 ETH (Ethereum) → 0.08542 BTC (Bitcoin)

📊 **Rate**: 1 ETH = 0.04271 BTC
💰 **You Send**: 2 ETH
🎯 **You Receive**: 0.08542 BTC

💵 **Fees**:
- Service Fee: 0.00085 BTC (0.5%)
- Network Fee: 0.0001 BTC
- **Net Receive**: 0.08447 BTC

⏱️ **Valid Until**: 2024-01-15 14:30:00 UTC
⏱️ **Estimated Time**: 5-10 minutes

Would you like to proceed with this swap?

---

User: Yes, swap it to my address bc1q...

OpenClaw: I'll create the swap order for you. Sending 0.08447 BTC to bc1q... Please confirm:

⚠️ **Please Confirm High-Value Transaction**

You are about to swap **2 ETH** (≈ $6000+) to BTC
Recipient: bc1q...

This action is irreversible.

Type 'CONFIRM' to proceed.

---

User: CONFIRM

OpenClaw: [Calling create_swap_order tool...]

✅ **Swap Order Created Successfully!**

📋 **Order ID**: `SWP-A7B3D9E2F1`

💰 **Send**: 2 ETH
📍 **Deposit Address**: `0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D`
⛓️ **Network**: Ethereum

🎯 **Receive**: 0.08447 BTC
📍 **Recipient**: `bc1q...`
⛓️ **Network**: Bitcoin

⏱️ **Expires At**: 2024-01-15 14:30:00 UTC

⚠️ **Important**: Send exactly **2 ETH** to the deposit address above.

📊 Track your order status with: `status SWP-A7B3D9E2F1`
```

---

## 九、API 参考

### REST API Endpoints

| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/v1/quote` | 获取实时报价 |
| POST | `/api/v1/orders` | 创建交换订单 |
| GET | `/api/v1/orders/{id}` | 获取订单详情 |
| GET | `/api/v1/currencies` | 列出支持的币种 |
| GET | `/api/v1/balance/{address}` | 查询钱包余额 |

### WebSocket 事件

| 事件 | 描述 |
|------|------|
| `order.created` | 订单创建 |
| `order.deposit_detected` | 存款检测 |
| `order.swapping` | 开始交换 |
| `order.completed` | 订单完成 |
| `price.update` | 价格更新 |
