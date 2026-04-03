// Currency types
export interface Currency {
  symbol: string;
  name: string;
  network: string;
  iconUrl: string;
  decimals: number;
  minAmount: string;
  maxAmount: string;
  isActive: boolean;
  priceUsd: string;
  change24h: string;
}

export interface CurrencyPair {
  from: Currency;
  to: Currency;
}

// Swap types
export interface Quote {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  fromAmount: string;
  toAmount: string;
  exchangeRate: string;
  serviceFee: string;
  networkFee: string;
  validUntil: number;
  estimatedTimeMinutes: number;
}

export interface SwapOrder {
  id: string;
  orderId: string;
  status: OrderStatus;
  fromCurrency: string;
  fromNetwork: string;
  toCurrency: string;
  toNetwork: string;
  fromAmount: string;
  toAmount: string;
  exchangeRate: string;
  serviceFee: string;
  networkFee: string;
  depositAddress: string;
  recipientAddress: string;
  refundAddress?: string;
  depositTxHash?: string;
  payoutTxHash?: string;
  depositConfirmations: number;
  createdAt: string;
  expiresAt: string;
  completedAt?: string;
}

export type OrderStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT'
  | 'DEPOSIT_CONFIRMED'
  | 'SWAPPING'
  | 'SENDING'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'FAILED';

// Privacy types
export type PrivacyLevel = 'STANDARD' | 'ENHANCED' | 'MAXIMUM';

export type MixingProtocol = 'TORNADO_CASH' | 'COINJOIN' | 'COINPARTY' | 'INTERNAL_POOL';

export interface MixingSession {
  sessionId: string;
  protocol: MixingProtocol;
  status: MixingStatus;
  depositAddress: string;
  depositTxHash?: string;
  withdrawAddress?: string;
  withdrawTxHash?: string;
  currentAnonymitySet: number;
  targetAnonymitySet: number;
  progressPercent: number;
  estimatedCompletion: string;
}

export type MixingStatus = 'PENDING' | 'DEPOSITED' | 'MIXING' | 'COMPLETED' | 'FAILED' | 'EXPIRED';

export interface PrivacySwapOrder extends SwapOrder {
  privacyLevel: PrivacyLevel;
  inputMixing?: MixingSession;
  outputMixing?: MixingSession;
  anonymityScore: number;
}

// Wallet types
export interface Wallet {
  id: string;
  name: string;
  address: string;
  chain: string;
  balance: string;
  iconUrl: string;
  isConnected: boolean;
}

// User types
export interface User {
  id: string;
  walletAddress?: string;
  email?: string;
  totalSwaps: number;
  totalVolume: string;
  affiliateCode?: string;
  createdAt: string;
}

// Notification types
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  orderId?: string;
  isRead: boolean;
  createdAt: string;
}

export type NotificationType =
  | 'ORDER_CREATED'
  | 'DEPOSIT_DETECTED'
  | 'ORDER_COMPLETED'
  | 'ORDER_FAILED'
  | 'PRICE_ALERT'
  | 'MIXING_COMPLETED';

// Theme types
export interface Theme {
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  error: string;
  text: string;
  textSecondary: string;
  border: string;
}

// Chart types
export interface PricePoint {
  timestamp: number;
  price: number;
}

export interface RatePoint {
  timestamp: number;
  rate: number;
}

// API types
export interface CreateSwapParams {
  fromCurrency: string;
  toCurrency: string;
  fromAmount: string;
  recipientAddress: string;
  refundAddress?: string;
  privacyLevel?: PrivacyLevel;
}

// Navigation types
export type RootStackParamList = {
  index: undefined;
  swap: { from?: string; to?: string; amount?: string } | undefined;
  'privacy-swap': { from?: string; to?: string; amount?: string; privacyLevel?: string } | undefined;
  'order/[id]': { id: string };
  history: undefined;
  settings: undefined;
  scan: { onScan: (data: string) => void };
  'ai-agent': undefined;
};
