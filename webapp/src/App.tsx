import { useEffect, useState } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Vault {
  address: string
  name: string
  protocol: { name: string }
  chainId: number
  analytics: {
    apy: { total: number; base: number; reward: number | null }
    apy30d: number | null
    tvl: { usd: string }
  }
}

interface VoteOption { vault: Vault; votes: number; voters: string[] }
interface PoolState {
  balance: string          // idle USDC
  activeVault: Vault | null
  activeBalance: string    // deposited USDC
  weeklyEarned: string
  vote: { options: VoteOption[]; endsAt: number; amount: string } | null
}

// ─── Config ───────────────────────────────────────────────────────────────────
const BOT_API = (import.meta as any).env?.VITE_BOT_API_URL ?? 'http://localhost:3001'
const EARN_API = 'https://earn.li.fi'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number, d = 2) => n.toFixed(d)
const fmtUsd = (s: string) => `$${parseFloat(s).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
const apyPct = (v: Vault) => fmt(v.analytics.apy.total)
const tvlM = (v: Vault) => fmt(Number(v.analytics.tvl.usd) / 1_000_000, 1)
const weeklyEst = (amount: string, apy: number) =>
  fmt((parseFloat(amount) * (apy / 100)) / 52)

// ─── Styles (inline — no CSS file needed) ─────────────────────────────────────
const s = {
  page: { padding: '16px', maxWidth: '420px', margin: '0 auto' } as const,
  card: {
    background: 'rgba(255,255,255,0.07)',
    borderRadius: '16px',
    padding: '16px',
    marginBottom: '12px',
  } as const,
  label: { fontSize: '11px', opacity: 0.6, textTransform: 'uppercase' as const, letterSpacing: '0.5px' },
  big: { fontSize: '28px', fontWeight: 700, margin: '4px 0' },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } as const,
  badge: (color: string) => ({
    background: color,
    borderRadius: '8px',
    padding: '2px 8px',
    fontSize: '12px',
    fontWeight: 600,
  }),
  btn: (primary = true) => ({
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    border: 'none',
    background: primary ? '#4CAF50' : 'rgba(255,255,255,0.1)',
    color: '#fff',
    fontSize: '16px',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '8px',
  } as const),
  progress: { background: 'rgba(255,255,255,0.1)', borderRadius: '8px', height: '8px', overflow: 'hidden' } as const,
  progressFill: (pct: number) => ({
    width: `${pct}%`,
    height: '100%',
    background: 'linear-gradient(90deg, #4CAF50, #81C784)',
    transition: 'width 0.5s ease',
  } as const),
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [pool, setPool] = useState<PoolState | null>(null)
  const [topVaults, setTopVaults] = useState<Vault[]>([])
  const [loading, setLoading] = useState(true)
  const [txPending, setTxPending] = useState(false)
  const [tab, setTab] = useState<'pool' | 'vaults'>('pool')

  // Get Telegram user info
  const tg = (window as any).Telegram?.WebApp
  const userId = tg?.initDataUnsafe?.user?.id?.toString() ?? 'demo'
  const chatId = new URLSearchParams(window.location.search).get('chatId') ?? '0'

  useEffect(() => {
    tg?.ready()
    tg?.expand()
    fetchData()
    const interval = setInterval(fetchData, 15_000) // refresh every 15s
    return () => clearInterval(interval)
  }, [])

  async function fetchData() {
    try {
      const [poolRes, vaultRes] = await Promise.all([
        fetch(`${BOT_API}/pool/${chatId}`).then(r => r.json()).catch(() => null),
        fetch(`${EARN_API}/v1/earn/vaults?chainId=8453&asset=USDC&sortBy=apy&minTvlUsd=1000000&limit=5`)
          .then(r => r.json()).then(d => d.data?.filter((v: Vault) => true) ?? []).catch(() => []),
      ])
      if (poolRes) setPool(poolRes)
      setTopVaults(vaultRes.slice(0, 5))
    } finally {
      setLoading(false)
    }
  }

  async function castVote(vaultIndex: number) {
    await fetch(`${BOT_API}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, userId, vaultIndex }),
    })
    fetchData()
    tg?.HapticFeedback?.impactOccurred('light')
  }

  async function executeDeposit() {
    setTxPending(true)
    tg?.HapticFeedback?.impactOccurred('medium')
    try {
      const res = await fetch(`${BOT_API}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId }),
      }).then(r => r.json())
      if (res.txHash) {
        tg?.HapticFeedback?.notificationOccurred('success')
        tg?.showAlert(`✅ Deposited! Tx: ${res.txHash.slice(0, 10)}...`)
        fetchData()
      }
    } catch {
      tg?.showAlert('❌ Transaction failed. Check pool wallet balance.')
    } finally {
      setTxPending(false)
    }
  }

  if (loading) return (
    <div style={{ ...s.page, textAlign: 'center', paddingTop: '40%' }}>
      <div style={{ fontSize: '32px' }}>⏳</div>
      <p style={{ opacity: 0.6, marginTop: '8px' }}>Loading pool...</p>
    </div>
  )

  const vote = pool?.vote
  const totalVotes = vote?.options.reduce((s, o) => s + o.votes, 0) ?? 0
  const secondsLeft = vote ? Math.max(0, Math.floor((vote.endsAt - Date.now()) / 1000)) : 0
  const myVote = vote?.options.findIndex(o => o.voters.includes(userId)) ?? -1

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={{ ...s.row, marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '20px', fontWeight: 700 }}>🏦 MiniDAO Yield</div>
          <div style={{ ...s.label, marginTop: '2px' }}>Group savings, trustless yield</div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['pool', 'vaults'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              ...s.badge(tab === t ? '#4CAF50' : 'rgba(255,255,255,0.1)'),
              cursor: 'pointer', border: 'none',
            }}>{t}</button>
          ))}
        </div>
      </div>

      {tab === 'pool' && <>
        {/* Pool Balance */}
        <div style={s.card}>
          <div style={s.label}>Pool Balance</div>
          <div style={s.big}>{fmtUsd(pool?.balance ?? '0')} USDC</div>
          {pool?.activeVault && (
            <div style={{ ...s.row, marginTop: '8px' }}>
              <span style={{ opacity: 0.7, fontSize: '13px' }}>
                Earning in {pool.activeVault.name}
              </span>
              <span style={s.badge('#1B5E20')}>
                {apyPct(pool.activeVault)}% APY
              </span>
            </div>
          )}
        </div>

        {/* Active Position */}
        {pool?.activeVault && (
          <div style={s.card}>
            <div style={s.label}>This Week's Earnings</div>
            <div style={s.big}>
              ~${weeklyEst(pool.activeBalance ?? '0', pool.activeVault.analytics.apy.total)}
            </div>
            <div style={{ opacity: 0.6, fontSize: '13px', marginTop: '4px' }}>
              {pool.activeVault.protocol.name} · ${parseFloat(pool.activeBalance ?? '0').toFixed(2)} deposited
            </div>
          </div>
        )}

        {/* Active Vote */}
        {vote && (
          <div style={s.card}>
            <div style={{ ...s.row, marginBottom: '12px' }}>
              <div style={{ fontWeight: 600 }}>🗳 Active Vote</div>
              <div style={s.badge('#E65100')}>
                {secondsLeft > 0 ? `${secondsLeft}s left` : 'Closing...'}
              </div>
            </div>
            <div style={{ opacity: 0.7, fontSize: '13px', marginBottom: '12px' }}>
              Deposit ${vote.amount} USDC — {totalVotes} vote{totalVotes !== 1 ? 's' : ''} cast
            </div>

            {vote.options.map((opt, i) => {
              const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0
              const isMyVote = myVote === i
              return (
                <div key={i} style={{ marginBottom: '10px' }}>
                  <div style={{ ...s.row, marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', fontWeight: isMyVote ? 700 : 400 }}>
                      {isMyVote ? '✓ ' : ''}{opt.vault.name}
                    </span>
                    <span style={{ fontSize: '13px', opacity: 0.8 }}>
                      {apyPct(opt.vault)}% · {opt.votes} vote{opt.votes !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={s.progress}>
                    <div style={s.progressFill(pct)} />
                  </div>
                  <button onClick={() => castVote(i)} style={{
                    ...s.btn(isMyVote),
                    padding: '8px',
                    fontSize: '13px',
                    marginTop: '4px',
                    background: isMyVote ? '#2E7D32' : 'rgba(255,255,255,0.08)',
                  }}>
                    {isMyVote ? '✓ Voted' : `Vote for ${opt.vault.protocol.name}`}
                  </button>
                </div>
              )
            })}

            {secondsLeft === 0 && totalVotes > 0 && (
              <button onClick={executeDeposit} disabled={txPending} style={s.btn()}>
                {txPending ? '⏳ Executing via LI.FI Composer...' : '🚀 Execute Winning Deposit'}
              </button>
            )}
          </div>
        )}

        {!vote && !pool?.activeVault && (
          <div style={{ ...s.card, textAlign: 'center', opacity: 0.6 }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>💤</div>
            <div>No active vote or position.</div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>
              Use <code>/pool 500</code> in the group chat to start one.
            </div>
          </div>
        )}
      </>}

      {tab === 'vaults' && (
        <div>
          <div style={{ ...s.label, marginBottom: '12px' }}>
            Top USDC Vaults · Live from LI.FI Earn API
          </div>
          {topVaults.map((v, i) => (
            <div key={v.address} style={s.card}>
              <div style={s.row}>
                <div>
                  <div style={{ fontWeight: 600 }}>{i + 1}. {v.name}</div>
                  <div style={{ opacity: 0.6, fontSize: '12px', marginTop: '2px' }}>
                    {v.protocol.name} · TVL ${tvlM(v)}M
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ ...s.badge('#1B5E20'), fontSize: '14px' }}>
                    {apyPct(v)}%
                  </div>
                  {v.analytics.apy30d && (
                    <div style={{ opacity: 0.5, fontSize: '11px', marginTop: '4px' }}>
                      30d: {fmt(v.analytics.apy30d)}%
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div style={{ opacity: 0.4, fontSize: '11px', textAlign: 'center', marginTop: '8px' }}>
            Refreshes every 15s · Powered by LI.FI Earn API
          </div>
        </div>
      )}
    </div>
  )
}
