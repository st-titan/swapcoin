import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, sepolia, bsc, polygon, arbitrum, base } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'SwapCoin',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID',
  chains: [mainnet, sepolia, bsc, polygon, arbitrum, base],
  ssr: true,
});
