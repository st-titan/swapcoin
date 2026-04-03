import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Currency, Quote, SwapOrder, PrivacyLevel } from '@types';

interface SwapState {
  // Form state
  fromCurrency: Currency | null;
  toCurrency: Currency | null;
  fromAmount: string;
  toAmount: string;
  recipientAddress: string;
  refundAddress: string;
  
  // Privacy
  privacyLevel: PrivacyLevel;
  minAnonymitySet: number;
  
  // Quote
  quote: Quote | null;
  isLoadingQuote: boolean;
  quoteError: string | null;
  
  // Order
  currentOrder: SwapOrder | null;
  isCreatingOrder: boolean;
  
  // Actions
  setFromCurrency: (currency: Currency | null) => void;
  setToCurrency: (currency: Currency | null) => void;
  setFromAmount: (amount: string) => void;
  setToAmount: (amount: string) => void;
  setRecipientAddress: (address: string) => void;
  setRefundAddress: (address: string) => void;
  setPrivacyLevel: (level: PrivacyLevel) => void;
  setMinAnonymitySet: (set: number) => void;
  setQuote: (quote: Quote | null) => void;
  setIsLoadingQuote: (loading: boolean) => void;
  setQuoteError: (error: string | null) => void;
  setCurrentOrder: (order: SwapOrder | null) => void;
  setIsCreatingOrder: (creating: boolean) => void;
  swapCurrencies: () => void;
  reset: () => void;
}

const initialState = {
  fromCurrency: null,
  toCurrency: null,
  fromAmount: '',
  toAmount: '',
  recipientAddress: '',
  refundAddress: '',
  privacyLevel: 'STANDARD' as PrivacyLevel,
  minAnonymitySet: 10,
  quote: null,
  isLoadingQuote: false,
  quoteError: null,
  currentOrder: null,
  isCreatingOrder: false,
};

export const useSwapStore = create<SwapState>()(
  persist(
    (set) => ({
      ...initialState,
      
      setFromCurrency: (currency) => set({ fromCurrency: currency }),
      setToCurrency: (currency) => set({ toCurrency: currency }),
      setFromAmount: (amount) => set({ fromAmount: amount }),
      setToAmount: (amount) => set({ toAmount: amount }),
      setRecipientAddress: (address) => set({ recipientAddress: address }),
      setRefundAddress: (address) => set({ refundAddress: address }),
      setPrivacyLevel: (level) => set({ privacyLevel: level }),
      setMinAnonymitySet: (setValue) => set({ minAnonymitySet: setValue }),
      setQuote: (quote) => set({ quote }),
      setIsLoadingQuote: (loading) => set({ isLoadingQuote: loading }),
      setQuoteError: (error) => set({ quoteError: error }),
      setCurrentOrder: (order) => set({ currentOrder: order }),
      setIsCreatingOrder: (creating) => set({ isCreatingOrder: creating }),
      
      swapCurrencies: () => set((state) => ({
        fromCurrency: state.toCurrency,
        toCurrency: state.fromCurrency,
        fromAmount: state.toAmount,
        toAmount: state.fromAmount,
      })),
      
      reset: () => set(initialState),
    }),
    {
      name: 'swap-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        fromCurrency: state.fromCurrency,
        toCurrency: state.toCurrency,
        privacyLevel: state.privacyLevel,
      }),
    }
  )
);
