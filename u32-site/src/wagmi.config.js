// src/wagmi.config.js
import { createConfig, http } from 'wagmi';
import { targetChain, rpcUrl } from './config/network';
import { walletConnect, injected } from 'wagmi/connectors';

export const wagmiConfig = createConfig({
  chains: [targetChain],
  connectors: [
    injected(), // 支持 MetaMask 等浏览器钱包
    ...(import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ? [walletConnect({
      projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID,
    })] : []),
  ],
  transports: {
    [targetChain.id]: http(rpcUrl),
  },
});
