import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@services/api';
import { SwapOrder, PrivacySwapOrder, CreateSwapParams } from '@types';

export const useOrder = (orderId: string) => {
  return useQuery<SwapOrder>({
    queryKey: ['order', orderId],
    queryFn: () => api.getOrder(orderId),
    refetchInterval: (data) => {
      if (data?.status === 'COMPLETED' || data?.status === 'FAILED') {
        return false;
      }
      return 5000; // Poll every 5 seconds
    },
  });
};

export const useCreateSwap = () => {
  return useMutation<SwapOrder, Error, CreateSwapParams>({
    mutationFn: api.createSwapOrder,
  });
};

export const useOrderHistory = (walletAddress?: string) => {
  return useQuery<SwapOrder[]>({
    queryKey: ['orders', 'history', walletAddress],
    queryFn: () => api.getOrderHistory(walletAddress),
  });
};

export const useMixingStatus = (orderId: string, enabled: boolean) => {
  return useQuery({
    queryKey: ['mixing', orderId],
    queryFn: () => api.getMixingStatus(orderId),
    enabled,
    refetchInterval: 5000,
  });
};
