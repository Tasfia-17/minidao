import { ethers } from 'ethers';
import { getComposerQuote } from './lifi';
import { Vault } from './types';

// ERC-20 minimal ABI for USDC approval
const ERC20_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
];

let _wallet: ethers.Wallet | null = null;

export function getPoolWallet(): ethers.Wallet {
  if (!_wallet) {
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL!);
    _wallet = new ethers.Wallet(process.env.POOL_WALLET_PRIVATE_KEY!, provider);
  }
  return _wallet;
}

export async function getUsdcBalance(address: string): Promise<string> {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL!);
  const usdc = new ethers.Contract(
    '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    ERC20_ABI,
    provider
  );
  const bal = await usdc.balanceOf(address);
  return ethers.formatUnits(bal, 6); // USDC has 6 decimals
}

export async function depositIntoVault(
  vault: Vault,
  amountUsdc: string
): Promise<string> {
  const wallet = getPoolWallet();
  const provider = wallet.provider!;
  const usdcAddress = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

  // 1. Get Composer quote
  const quote = await getComposerQuote(vault, wallet.address, amountUsdc);
  const txReq = quote.transactionRequest;

  if (!txReq) throw new Error('No transactionRequest in Composer quote');

  // 2. Check if approval needed — use approvalAddress from estimate
  const spender: string = quote.estimate?.approvalAddress ?? txReq.to;
  const usdc = new ethers.Contract(usdcAddress, ERC20_ABI, wallet);
  const decimals = 6;
  const amountWei = BigInt(Math.floor(parseFloat(amountUsdc) * 10 ** decimals));
  const allowance: bigint = await usdc.allowance(wallet.address, spender);

  if (allowance < amountWei) {
    const approveTx = await usdc.approve(spender, amountWei * 2n); // approve 2x for safety
    await approveTx.wait();
  }

  // 3. Send the Composer transaction (all values are hex strings from the API)
  const tx = await wallet.sendTransaction({
    to: txReq.to,
    data: txReq.data,
    value: txReq.value ?? '0x0',
    gasLimit: txReq.gasLimit,
    gasPrice: txReq.gasPrice,
  });

  await tx.wait();
  return tx.hash;
}
