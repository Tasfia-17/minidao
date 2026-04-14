import { useState } from 'react'

interface Vault { address: string; name: string; protocol: { name: string }; analytics: { apy: { total: number }; apy30d: number | null; tvl: { usd: string } } }
interface VoteOption { vault: Vault; votes: number; voters: string[] }
export interface PoolState { balance: string; activeVault: Vault | null; activeBalance: string; weeklyEarned: string; vote: { amount: string; endsAt: number; options: VoteOption[] } | null; positions: any[] }

const BOT_API = (import.meta as any).env?.VITE_BOT_API_URL ?? 'http://localhost:3001'
const fmt = (n: number, d = 2) => n.toFixed(d)
const fmtUsd = (s: string) => `$${parseFloat(s || '0').toLocaleString('en-US', { maximumFractionDigits: 2 })}`
const weeklyEst = (amount: string, apy: number) => fmt((parseFloat(amount || '0') * (apy / 100)) / 52)

export default function Pool({ pool, chatId, userId, onRefresh, tg }: { pool: PoolState | null; chatId: string; userId: string; onRefresh: () => void; tg: any }) {
  const [txPending, setTxPending] = useState(false)
  const vote = pool?.vote
  const totalVotes = vote?.options.reduce((s, o) => s + o.votes, 0) ?? 0
  const myVote = vote?.options.findIndex(o => o.voters.includes(userId)) ?? -1
  const secondsLeft = vote ? Math.max(0, Math.floor((vote.endsAt - Date.now()) / 1000)) : 0

  async function castVote(i: number) {
    await fetch(`${BOT_API}/vote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId, userId, vaultIndex: i }) })
    tg?.HapticFeedback?.impactOccurred('light')
    onRefresh()
  }

  async function executeDeposit() {
    setTxPending(true)
    tg?.HapticFeedback?.impactOccurred('medium')
    try {
      const r = await fetch(`${BOT_API}/execute`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId }) }).then(r => r.json())
      if (r.txHash) { tg?.HapticFeedback?.notificationOccurred('success'); tg?.showAlert(`Deposited! Tx: ${r.txHash.slice(0, 10)}...`); onRefresh() }
    } catch { tg?.showAlert('Transaction failed.') }
    finally { setTxPending(false) }
  }

  return (
    <div className="p-4 space-y-4">
      <div className="liquid-glass rounded-[24px] p-6">
        <div className="font-mono text-[11px] uppercase text-[#EFF4FF]/50 mb-1">Pool Balance</div>
        <div className="font-[Anton] text-[42px] text-[#EFF4FF] leading-none">{fmtUsd(pool?.balance ?? '0')}</div>
        <div className="font-mono text-[11px] uppercase text-[#EFF4FF]/40 mt-1">USDC · Base Chain</div>
        {pool?.activeVault && (
          <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
            <div>
              <div className="font-[Anton] text-base uppercase text-[#6FFF00]">{pool.activeVault.name}</div>
              <div className="font-mono text-xs text-[#EFF4FF]/60">{pool.activeVault.protocol.name} · {fmt(pool.activeVault.analytics.apy.total)}% APY</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[11px] text-[#EFF4FF]/50">Est. weekly</div>
              <div className="font-[Anton] text-lg text-[#6FFF00]">${weeklyEst(pool.activeBalance, pool.activeVault.analytics.apy.total)}</div>
            </div>
          </div>
        )}
      </div>

      {vote ? (
        <div className="liquid-glass rounded-[24px] p-6">
          <div className="flex justify-between items-center mb-4">
            <div className="font-[Anton] text-lg uppercase text-[#EFF4FF]">Active Vote</div>
            <div className="liquid-glass rounded-full px-3 py-1 font-mono text-xs text-[#FFB74D]">{secondsLeft > 0 ? `${secondsLeft}s` : 'Closing'}</div>
          </div>
          <div className="font-mono text-xs text-[#EFF4FF]/50 mb-4">Deposit ${vote.amount} USDC · {totalVotes} votes</div>
          <div className="space-y-3">
            {vote.options.map((opt, i) => {
              const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0
              const isMe = myVote === i
              return (
                <div key={i}>
                  <div className="flex justify-between mb-1">
                    <span className={`font-[Anton] text-sm uppercase ${isMe ? 'text-[#6FFF00]' : 'text-[#EFF4FF]'}`}>{isMe ? '✓ ' : ''}{opt.vault.name}</span>
                    <span className="font-mono text-xs text-[#EFF4FF]/60">{fmt(opt.vault.analytics.apy.total)}% · {opt.votes}v</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-2">
                    <div className="h-full bg-gradient-to-r from-[#6FFF00] to-[#4CAF50] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <button onClick={() => castVote(i)} className={`w-full py-2 rounded-xl font-[Anton] text-xs uppercase transition-colors ${isMe ? 'bg-[#6FFF00]/20 text-[#6FFF00]' : 'liquid-glass text-[#EFF4FF] hover:bg-white/10'}`}>
                    {isMe ? 'Voted' : `Vote ${opt.vault.protocol.name}`}
                  </button>
                </div>
              )
            })}
          </div>
          {secondsLeft === 0 && totalVotes > 0 && (
            <button onClick={executeDeposit} disabled={txPending} className="mt-4 w-full py-4 rounded-2xl bg-[#6FFF00] text-[#010828] font-[Anton] text-sm uppercase disabled:opacity-50">
              {txPending ? 'Executing via LI.FI Composer...' : 'Execute Deposit'}
            </button>
          )}
        </div>
      ) : !pool?.activeVault ? (
        <div className="liquid-glass rounded-[24px] p-8 text-center">
          <div className="font-[Condiment] text-[#6FFF00] text-5xl mb-3">Ready</div>
          <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-2">No Active Vote</div>
          <div className="font-mono text-xs uppercase text-[#EFF4FF]/40">Type /pool 500 in your Telegram group</div>
        </div>
      ) : null}

      {(pool?.positions?.length ?? 0) > 0 && (
        <div className="liquid-glass rounded-[24px] p-6">
          <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-3">On-chain Positions</div>
          {pool!.positions.slice(0, 3).map((pos: any, i: number) => (
            <div key={i} className="flex justify-between py-2 border-b border-white/5 last:border-0">
              <div className="font-mono text-xs text-[#EFF4FF]/70">{pos.asset?.symbol} · {pos.protocolName}</div>
              <div className="font-[Anton] text-sm text-[#6FFF00]">${parseFloat(pos.balanceUsd).toFixed(2)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
