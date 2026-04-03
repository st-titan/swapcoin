import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';

import { Quote, SwapOrder, PrivacySwapOrder, Currency, PrivacyLevel } from '@types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.swapcoin.io/v1';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      async (config) => {
        const token = await SecureStore.getItemAsync('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response: AxiosResponse) => response.data,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          await SecureStore.deleteItemAsync('auth_token');
        }
        return Promise.reject(error);
      }
    );
  }

  // Quotes
  async getQuote(
    fromCurrency: string,
    toCurrency: string,
    amount: string,
    fromNetwork?: string,
    toNetwork?: string
  ): Promise<Quote> {
    return this.client.get('/quotes', {
      params: {
        from: fromCurrency,
        to: toCurrency,
        amount,
        fromNetwork,
        toNetwork,
      },
    });
  }

  // Standard Swap
  async createSwapOrder(params: {
    fromCurrency: string;
    toCurrency: string;
    fromAmount: string;
    recipientAddress: string;
    refundAddress?: string;
    fromNetwork?: string;
    toNetwork?: string;
  }): Promise<SwapOrder> {
    return this.client.post('/orders', params);
  }

  async getOrder(orderId: string): Promise<SwapOrder> {
    return this.client.get(`/orders/${orderId}`);
  }

  async getOrderStatus(orderId: string): Promise<{ status: string; progress: number }> {
    return this.client.get(`/orders/${orderId}/status`);
  }

  // Privacy Swap
  async createPrivacySwapOrder(params: {
    fromCurrency: string;
    toCurrency: string;
    fromAmount: string;
    recipientAddress: string;
    privacyLevel: PrivacyLevel;
    minAnonymitySet?: number;
  }): Promise<PrivacySwapOrder> {
    return this.client.post('/privacy-swaps', {
      ...params,
      privacy: {
        level: params.privacyLevel.toLowerCase(),
        min_anonymity_set: params.minAnonymitySet || 10,
      },
    });
  }

  async getPrivacySwapOrder(orderId: string): Promise<PrivacySwapOrder> {
    return this.client.get(`/privacy-swaps/${orderId}`);
  }

  async getMixingStatus(orderId: string): Promise<{
    status: string;
    currentAnonymitySet: number;
    targetAnonymitySet: number;
    progressPercent: number;
    estimatedCompletion: string;
  }> {
    return this.client.get(`/privacy-swaps/${orderId}/mixing-status`);
  }

  // Currencies
  async getCurrencies(): Promise<Currency[]> {
    return this.client.get('/currencies');
  }

  async getCurrency(symbol: string): Promise<Currency> {
    return this.client.get(`/currencies/${symbol}`);
  }

  // Price History (for charts)
  async getPriceHistory(
    symbol: string,
    range: '1H' | '1D' | '1W' | '1M' | '1Y'
  ): Promise<Array<{ timestamp: number; price: number }>> {
    return this.client.get(`/prices/history`, {
      params: { symbol, range },
    });
  }

  async getExchangeRateHistory(
    from: string,
    to: string,
    range: '1H' | '1D' | '1W' | '1M' | '1Y'
  ): Promise<Array<{ timestamp: number; rate: number }>> {
    return this.client.get(`/rates/history`, {
      params: { from, to, range },
    });
  }

  // History
  async getOrderHistory(walletAddress?: string): Promise<SwapOrder[]> {
    return this.client.get('/orders/history', {
      params: { walletAddress },
    });
  }

  // Utils
  async validateAddress(address: string, currency: string, network?: string): Promise<{
    valid: boolean;
    type?: string;
    error?: string;
  }> {
    return this.client.post('/validate-address', {
      address,
      currency,
      network,
    });
  }

  async estimateGas(network: string, transactionType: string): Promise<{
    gasPrice: string;
    estimatedCost: string;
  }> {
    return this.client.get('/estimate-gas', {
      params: { network, transactionType },
    });
  }

  // Push Notifications
  async registerPushToken(token: string): Promise<void> {
    return this.client.post('/notifications/register', { token });
  }

  async unregisterPushToken(token: string): Promise<void> {
    return this.client.post('/notifications/unregister', { token });
  }

  // Price Alerts
  async createPriceAlert(params: {
    currency: string;
    targetPrice: number;
    condition: 'above' | 'below';
  }): Promise<{ id: string }> {
    return this.client.post('/alerts/price', params);
  }

  async deletePriceAlert(alertId: string): Promise<void> {
    return this.client.delete(`/alerts/price/${alertId}`);
  }

  async getPriceAlerts(): Promise<Array<{
    id: string;
    currency: string;
    targetPrice: number;
    condition: 'above' | 'below';
    createdAt: string;
  }>> {
    return this.client.get('/alerts/price');
  }
}

export const api = new ApiService();
