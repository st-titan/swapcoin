import { useQuery } from '@tanstack/react-query';
import { api } from '@services/api';
import { Currency, Quote } from '@types';

export const useCurrencies = () => {
  return useQuery<Currency[]>({
    queryKey: ['currencies'],
    queryFn: api.getCurrencies,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCurrency = (symbol: string) => {
  return useQuery<Currency>({
    queryKey: ['currency', symbol],
    queryFn: () => api.getCurrency(symbol),
    enabled: !!symbol,
  });
};

interface QuoteParams {
  from: string;
  to: string;
  amount: string;
}

export const useQuote = (params: QuoteParams, options?: { enabled?: boolean }) => {
  return useQuery<Quote>({
    queryKey: ['quote', params],
    queryFn: () => api.getQuote(params.from, params.to, params.amount),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 30, // 30 seconds
  });
};
