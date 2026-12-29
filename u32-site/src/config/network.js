import { bsc, bscTestnet, arbitrum } from 'wagmi/chains';

// Unix32 (U32) runs on BNB Smart Chain. Default: BSC mainnet (56); set VITE_CHAIN_ID=97 for BSC testnet.
const chainId = Number(import.meta.env.VITE_CHAIN_ID || 56);
export const targetChain = [bsc, bscTestnet, arbitrum].find((chain) => chain.id === chainId);
if (!targetChain) throw new Error(`Unsupported VITE_CHAIN_ID: ${chainId}`);

function validateHttpUrl(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal)) {
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    // fall back to chain default
  }
  return fallback;
}

export const rpcUrl = validateHttpUrl(import.meta.env.VITE_RPC_URL, targetChain.rpcUrls.default.http[0]);
export const explorerUrl = validateHttpUrl(
  import.meta.env.VITE_EXPLORER_URL,
  targetChain.blockExplorers.default.url
).replace(/\/+$/, '').replace(/\/tx$/, '');
