import { api } from './api';
import { PrivacyLevel } from '@types';

export type AgentIntent = 
  | 'GET_QUOTE'
  | 'CREATE_SWAP'
  | 'CREATE_PRIVACY_SWAP'
  | 'GET_ORDER_STATUS'
  | 'GET_HISTORY'
  | 'HELP'
  | 'UNKNOWN';

export interface AgentMessage {
  role: 'user' | 'assistant';
  content: string;
  intent?: AgentIntent;
  data?: any;
  action?: string;
  speak?: boolean;
}

interface ParsedIntent {
  intent: AgentIntent;
  entities: {
    fromCurrency?: string;
    toCurrency?: string;
    amount?: string;
    privacyLevel?: PrivacyLevel;
    orderId?: string;
  };
}

class AIAgentService {
  private conversationContext: AgentMessage[] = [];

  async processMessage(message: string): Promise<AgentMessage> {
    // Parse user intent
    const parsed = this.parseIntent(message);
    
    // Add to context
    this.conversationContext.push({
      role: 'user',
      content: message,
      intent: parsed.intent,
    });

    // Process based on intent
    let response: AgentMessage;

    switch (parsed.intent) {
      case 'GET_QUOTE':
        response = await this.handleGetQuote(parsed.entities);
        break;
      case 'CREATE_SWAP':
        response = await this.handleCreateSwap(parsed.entities);
        break;
      case 'CREATE_PRIVACY_SWAP':
        response = await this.handleCreatePrivacySwap(parsed.entities);
        break;
      case 'GET_ORDER_STATUS':
        response = await this.handleGetOrderStatus(parsed.entities);
        break;
      case 'GET_HISTORY':
        response = await this.handleGetHistory();
        break;
      case 'HELP':
        response = this.handleHelp();
        break;
      default:
        response = this.handleUnknown(message);
    }

    // Add response to context
    this.conversationContext.push(response);

    // Keep context limited to last 10 messages
    if (this.conversationContext.length > 10) {
      this.conversationContext = this.conversationContext.slice(-10);
    }

    return response;
  }

  private parseIntent(message: string): ParsedIntent {
    const lowerMsg = message.toLowerCase();
    const entities: ParsedIntent['entities'] = {};

    // Extract currency pairs
    const currencyPattern = /(\d+\.?\d*)?\s*(btc|eth|usdt|usdc|bnb|sol|avax|matic|arb|op|dai)/gi;
    const matches = [...message.matchAll(currencyPattern)];
    
    if (matches.length >= 2) {
      entities.fromCurrency = matches[0][2].toUpperCase();
      entities.toCurrency = matches[1][2].toUpperCase();
      entities.amount = matches[0][1] || '1';
    } else if (matches.length === 1) {
      entities.fromCurrency = matches[0][2].toUpperCase();
      entities.amount = matches[0][1] || '1';
    }

    // Detect privacy level
    if (lowerMsg.includes('maximum') || lowerMsg.includes('max privacy')) {
      entities.privacyLevel = 'MAXIMUM';
    } else if (lowerMsg.includes('enhanced') || lowerMsg.includes('privacy')) {
      entities.privacyLevel = 'ENHANCED';
    } else {
      entities.privacyLevel = 'STANDARD';
    }

    // Detect order ID
    const orderIdPattern = /(swp|ord)-?[a-z0-9]{6,}/i;
    const orderMatch = message.match(orderIdPattern);
    if (orderMatch) {
      entities.orderId = orderMatch[0].toUpperCase();
    }

    // Determine intent
    let intent: AgentIntent = 'UNKNOWN';

    if (lowerMsg.includes('swap') || lowerMsg.includes('exchange') || lowerMsg.includes('convert')) {
      if (entities.privacyLevel && entities.privacyLevel !== 'STANDARD') {
        intent = 'CREATE_PRIVACY_SWAP';
      } else {
        intent = 'CREATE_SWAP';
      }
    } else if (lowerMsg.includes('quote') || lowerMsg.includes('price') || lowerMsg.includes('rate') || lowerMsg.includes('how much')) {
      intent = 'GET_QUOTE';
    } else if (lowerMsg.includes('status') || lowerMsg.includes('check') || lowerMsg.includes('where') || lowerMsg.includes('track')) {
      intent = 'GET_ORDER_STATUS';
    } else if (lowerMsg.includes('history') || lowerMsg.includes('past') || lowerMsg.includes('previous')) {
      intent = 'GET_HISTORY';
    } else if (lowerMsg.includes('help') || lowerMsg.includes('what can')) {
      intent = 'HELP';
    }

    return { intent, entities };
  }

  private async handleGetQuote(entities: ParsedIntent['entities']): Promise<AgentMessage> {
    if (!entities.fromCurrency || !entities.toCurrency) {
      return {
        role: 'assistant',
        content: 'I can help you get a quote! Please tell me which currencies you want to swap. For example: "How much BTC for 1 ETH?"',
        intent: 'GET_QUOTE',
      };
    }

    try {
      const quote = await api.getQuote(
        entities.fromCurrency,
        entities.toCurrency,
        entities.amount || '1'
      );

      return {
        role: 'assistant',
        content: `💱 Exchange Rate:\n\n${quote.fromAmount} ${quote.fromCurrency} = ${quote.toAmount} ${quote.toCurrency}\n\nRate: 1 ${quote.fromCurrency} = ${parseFloat(quote.exchangeRate).toFixed(6)} ${quote.toCurrency}\nFees: ${quote.serviceFee} ${quote.toCurrency} (Service) + ${quote.networkFee} ${quote.toCurrency} (Network)\n\nValid for 2 minutes`,
        intent: 'GET_QUOTE',
        data: {
          quote,
          actions: [
            {
              id: 'swap',
              label: 'Create Swap',
              type: 'CREATE_SWAP',
              data: {
                from: entities.fromCurrency,
                to: entities.toCurrency,
                amount: entities.amount,
              },
            },
          ],
        },
      };
    } catch (error) {
      return {
        role: 'assistant',
        content: 'Sorry, I couldn\'t get a quote for that pair. Please check if both currencies are supported.',
        intent: 'GET_QUOTE',
      };
    }
  }

  private async handleCreateSwap(entities: ParsedIntent['entities']): Promise<AgentMessage> {
    if (!entities.fromCurrency || !entities.toCurrency) {
      return {
        role: 'assistant',
        content: 'I can help you create a swap! Please tell me:\n1. Which currency you want to send\n2. Which currency you want to receive\n3. How much you want to swap\n\nFor example: "Swap 1 ETH to BTC"',
        intent: 'CREATE_SWAP',
      };
    }

    return {
      role: 'assistant',
      content: `I'll help you swap ${entities.amount} ${entities.fromCurrency} to ${entities.toCurrency}.\n\nTap "Create Swap" to proceed to the confirmation screen.`,
      intent: 'CREATE_SWAP',
      action: 'CREATE_SWAP',
      data: {
        from: entities.fromCurrency,
        to: entities.toCurrency,
        amount: entities.amount,
      },
    };
  }

  private async handleCreatePrivacySwap(entities: ParsedIntent['entities']): Promise<AgentMessage> {
    const privacyLevel = entities.privacyLevel || 'ENHANCED';
    const privacyName = privacyLevel === 'MAXIMUM' ? 'Maximum Privacy' : 'Enhanced Privacy';

    return {
      role: 'assistant',
      content: `🔒 ${privacyName} Swap\n\nI'll create a private swap for ${entities.amount} ${entities.fromCurrency} to ${entities.toCurrency}.\n\nYour transaction will be mixed with others to break the on-chain link. ${privacyLevel === 'MAXIMUM' ? 'This includes both input and output mixing for maximum anonymity.' : ''}\n\nTap "Create Private Swap" to proceed.`,
      intent: 'CREATE_PRIVACY_SWAP',
      action: 'CREATE_PRIVACY_SWAP',
      data: {
        from: entities.fromCurrency,
        to: entities.toCurrency,
        amount: entities.amount,
        privacyLevel,
      },
    };
  }

  private async handleGetOrderStatus(entities: ParsedIntent['entities']): Promise<AgentMessage> {
    if (!entities.orderId) {
      return {
        role: 'assistant',
        content: 'I can check your order status! Please provide your order ID (e.g., SWP-ABC123).',
        intent: 'GET_ORDER_STATUS',
      };
    }

    try {
      const order = await api.getOrder(entities.orderId);

      return {
        role: 'assistant',
        content: `Order #${entities.orderId}\n\nStatus: ${order.status}\nFrom: ${order.fromAmount} ${order.fromCurrency}\nTo: ${order.toAmount} ${order.toCurrency}\n\nTap "View Details" to see more information.`,
        intent: 'GET_ORDER_STATUS',
        action: 'VIEW_ORDER',
        data: { orderId: entities.orderId },
      };
    } catch (error) {
      return {
        role: 'assistant',
        content: `I couldn't find order #${entities.orderId}. Please check the order ID and try again.`,
        intent: 'GET_ORDER_STATUS',
      };
    }
  }

  private async handleGetHistory(): Promise<AgentMessage> {
    return {
      role: 'assistant',
      content: 'I\'ll show you your swap history.',
      intent: 'GET_HISTORY',
      action: 'VIEW_HISTORY',
    };
  }

  private handleHelp(): AgentMessage {
    return {
      role: 'assistant',
      content: `🤖 Here\'s what I can help you with:\n\n• **Get a quote**: "How much BTC for 1 ETH?"\n• **Create a swap**: "Swap 0.5 ETH to BTC"\n• **Privacy swap**: "Swap 1 ETH to BTC with enhanced privacy"\n• **Check order**: "Status of order SWP-ABC123"\n• **View history**: "Show my swap history"\n\nJust type naturally and I\'ll understand!`,
      intent: 'HELP',
    };
  }

  private handleUnknown(message: string): AgentMessage {
    return {
      role: 'assistant',
      content: `I'm not sure I understood. You said: "${message}"\n\nHere are some things you can ask me:\n• "Swap 1 ETH to BTC"\n• "How much is 1 ETH worth in BTC?"\n• "Check my order SWP-ABC123"\n• "Show my history"\n\nOr type "help" for more options.`,
      intent: 'UNKNOWN',
      speak: false,
    };
  }

  clearContext() {
    this.conversationContext = [];
  }

  getContext() {
    return this.conversationContext;
  }
}

export const aiAgentService = new AIAgentService();
