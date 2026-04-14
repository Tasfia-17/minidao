import { Vault } from './types';

const EARN_API = 'https://earn.li.fi';
const COMPOSER_API = 'https://li.quest';

// USDC on Base
const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const BASE_CHAIN_ID = 8453;

export async function getTopVaults(limit = 3): Promise<Vault[]> {
  const params = new URLSearchParams({
    chainId: String(BASE_CHAIN_ID),
    asset: 'USDC',
    sortBy: 'apy',
    minTvlUsd: '1000000', // $1M+ TVL = safer vaults only
    limit: String(limit),
  });

  const res = await fetch(`${EARN_API}/v1/earn/vaults?${params}`, {
    headers: { 'x-lifi-api-key': process.env.LIFI_API_KEY! },
  });

  if (!res.ok) throw new Error(`Earn API error: ${res.status}`);
  const { data } = await res.json();

  return (data as Vault[]).filter((v) => v.isTransactional).slice(0, limit);
}

export async function getComposerQuote(
  vault: Vault,
  fromAddress: string,
  amountUsdc: string // human readable e.g. "100"
) {
  const decimals = vault.underlyingTokens[0]?.decimals ?? 6;
  const fromAmount = (parseFloat(amountUsdc) * 10 ** decimals).toFixed(0);

  const params = new URLSearchParams({
    fromChain: String(BASE_CHAIN_ID),
    toChain: String(vault.chainId),
    fromToken: USDC_BASE,
    toToken: vault.address,
    fromAddress,
    toAddress: fromAddress,
    fromAmount,
  });

  const res = await fetch(`${COMPOSER_API}/v1/quote?${params}`, {
    headers: { 'x-lifi-api-key': process.env.LIFI_API_KEY! },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Composer error: ${res.status} - ${JSON.stringify(err)}`);
  }

  return res.json();
}

export async function getPortfolioPositions(walletAddress: string) {
  const res = await fetch(
    `${EARN_API}/v1/earn/portfolio/${walletAddress}/positions`,
    { headers: { 'x-lifi-api-key': process.env.LIFI_API_KEY! } }
  );
  if (!res.ok) return { positions: [] };
  return res.json();
}

// Format vault for display in Telegram message
// NOTE: LI.FI API returns APY already as percentage (e.g. 6.5 = 6.5%), NOT decimal
export function formatVault(vault: Vault, index: number): string {
  const apy = vault.analytics.apy.total.toFixed(2);
  const apy30d = vault.analytics.apy30d
    ? vault.analytics.apy30d.toFixed(2)
    : 'N/A';
  const tvl = (Number(vault.analytics.tvl.usd) / 1_000_000).toFixed(1);
  const reward = vault.analytics.apy.reward
    ? ` (+${vault.analytics.apy.reward.toFixed(2)}% rewards)`
    : '';

  return (
    `*${index + 1}. ${vault.name}*\n` +
    `   Protocol: ${vault.protocol.name}\n` +
    `   APY: ${apy}%${reward}\n` +
    `   30d avg: ${apy30d}%\n` +
    `   TVL: $${tvl}M`
  );
}

// Estimate weekly earnings — apy is already in % (e.g. 6.5 means 6.5%)
export function weeklyEarnings(amountUsdc: string, apyTotal: number): string {
  const weekly = (parseFloat(amountUsdc) * (apyTotal / 100)) / 52;
  return weekly.toFixed(2);
}
