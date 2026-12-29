import { bsc, bscTestnet, arbitrum } from 'wagmi/chains';

// Unix32 (U32) runs on BNB Smart Chain. Default: BSC mainnet (56); set VITE_CHAIN_ID=97 for BSC testnet.
const chainId = Number(import.meta.env.VITE_CHAIN_ID || 56);
export const targetChain = [bsc, bscTestnet, arbitrum].find((chain) => chain.id === chainId);
if (!targetChain) throw new Error(`Unsupported VITE_CHAIN_ID: ${chainId}`);
export const rpcUrl = import.meta.env.VITE_RPC_URL || targetChain.rpcUrls.default.http[0];
export const explorerUrl = (import.meta.env.VITE_EXPLORER_URL || targetChain.blockExplorers.default.url)
  .replace(/\/+$/, '').replace(/\/tx$/, '');
