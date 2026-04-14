// Types for the MiniDAO Yield bot

export interface Vault {
  address: string;
  name: string;
  protocol: { name: string; url: string };
  chainId: number;
  network: string;
  underlyingTokens: Array<{ address: string; symbol: string; decimals: number }>;
  analytics: {
    apy: { base: number; reward: number | null; total: number };
    apy1d: number | null;
    apy7d: number | null;
    apy30d: number | null;
    tvl: { usd: string };
  };
  isTransactional: boolean;
  isRedeemable: boolean;
  tags: string[];
}

export interface VoteSession {
  chatId: number;
  messageId: number;
  vaults: Vault[];          // top 3 options
  votes: Map<number, number>; // userId -> vaultIndex
  endsAt: number;           // unix ms
  depositAmount: string;    // in USDC (human readable)
  initiator: number;        // userId who started
}

export interface Pool {
  chatId: number;
  walletAddress: string;    // pool EOA address
  depositedVault: Vault | null;
  depositedAt: number | null;
  depositAmountUsdc: string | null; // human readable
  txHash: string | null;
  members: Set<number>;     // userIds who contributed
}
