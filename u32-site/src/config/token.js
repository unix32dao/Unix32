// Unix32 (U32) token settings shared by the site.
import { isAddress } from 'viem';
import { targetChain, explorerUrl } from './network';

export const TOKEN_NAME = 'Unix32';
export const TOKEN_SYMBOL = 'U32';
export const TOKEN_DECIMALS = 18;
export const TOTAL_SUPPLY_TEXT = '2,147,483,647';

const rawAddress = import.meta.env.VITE_CONTRACT_ADDRESS || '';
export const TOKEN_ADDRESS = isAddress(rawAddress) ? rawAddress : '';
export const tokenExplorerUrl = TOKEN_ADDRESS ? `${explorerUrl}/token/${TOKEN_ADDRESS}` : '';

// PancakeSwap swap link. BSC mainnet uses chain=bsc; for BSC testnet the official UI may not
// list testnet pools, so the link is only a convenience there.
export const pancakeSwapUrl = TOKEN_ADDRESS
  ? `https://pancakeswap.finance/swap?chain=${targetChain.id === 97 ? 'bscTestnet' : 'bsc'}&outputCurrency=${TOKEN_ADDRESS}`
  : '';

// Deploy-time allocation (team 0%). Must match the constructor arguments used at deployment.
export const ALLOCATIONS = [
  { key: 'LP', labelKey: 'allocLP', percent: '50%', amount: '1,073,741,824', noteKey: 'allocLPNote' },
  { key: 'COMMUNITY', labelKey: 'allocCommunity', percent: '35%', amount: '751,619,276', noteKey: 'allocCommunityNote' },
  { key: 'ECOSYSTEM', labelKey: 'allocEcosystem', percent: '13%', amount: '279,172,874', noteKey: 'allocEcosystemNote' },
  { key: 'OPS', labelKey: 'allocOps', percent: '2%', amount: '42,949,673', noteKey: 'allocOpsNote' },
  { key: 'TEAM', labelKey: 'allocTeam', percent: '0%', amount: '0', noteKey: 'allocTeamNote' },
];
