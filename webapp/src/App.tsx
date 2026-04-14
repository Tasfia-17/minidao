import { useEffect, useState } from 'react'
import { Mail, ChevronRight, GitBranch, ExternalLink } from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────
interface Vault {
  address: string
  name: string
  protocol: { name: string }
  analytics: {
    apy: { total: number; reward: number | null }
    apy30d: number | null
    tvl: { usd: string }
  }
}

interface Position {
  protocolName: string
  asset: { symbol: string }
  balanceUsd: string
}

interface PoolState {
  balance: string
  activeVault: Vault | null
  activeBalance: string
  vote: {
    amount: string
    endsAt: number
    options: { vault: Vault; votes: number; voters: string[] }[]
  } | null
  positions: Position[]
}

// ── Config ────────────────────────────────────────────────────────────────────
const BOT_API = (import.meta as any).env?.VITE_BOT_API_URL ?? 'http://localhost:3001'
const EARN_API = 'https://earn.li.fi'

const VIDEOS = {
  hero: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_045634_e1c98c76-1265-4f5c-882a-4276f2080894.mp4',
  about: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_151551_992053d1-3d3e-4b8c-abac-45f22158f411.mp4',
  cta: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055729_72d66327-b59e-4ae9-bb70-de6ccb5ecdb0.mp4',
  card1: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_053923_22c0a6a5-313c-474c-85ff-3b50d25e944a.mp4',
  card2: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_054411_511c1b7a-fb2f-42ef-bf6c-32c0b1a06e79.mp4',
  card3: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055427_ac7035b5-9f3b-4289-86fc-941b2432317d.mp4',
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (n: number, d = 2) => n.toFixed(d)
const fmtUsd = (s: string) => `$${parseFloat(s || '0').toLocaleString('en-US', { maximumFractionDigits: 2 })}`
const weeklyEst = (amount: string, apy: number) => fmt((parseFloat(amount || '0') * (apy / 100)) / 52)

function Video({ src, cover = true }: { src: string; cover?: boolean }) {
  return (
    <video
      src={src}
      autoPlay loop muted playsInline
      className={cover ? 'absolute inset-0 w-full h-full object-cover' : 'w-full h-auto block'}
    />
  )
}

function SocialIcons({ vertical = false }: { vertical?: boolean }) {
  const cls = vertical
    ? 'flex flex-col'
    : 'flex flex-row gap-3 justify-center'
  const btnCls = vertical
    ? 'liquid-glass w-14 h-14 flex items-center justify-center hover:bg-white/10 transition-colors border-b border-white/10 last:border-0'
    : 'liquid-glass w-14 h-14 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors'
  return (
    <div className={cls}>
      <a href="mailto:tasfiac29@gmail.com" className={btnCls}><Mail size={20} className="text-[#EFF4FF]" /></a>
      <a href="https://x.com" target="_blank" rel="noreferrer" className={btnCls}><ExternalLink size={20} className="text-[#EFF4FF]" /></a>
      <a href="https://github.com/Tasfia-17/minidao" target="_blank" rel="noreferrer" className={btnCls}><GitBranch size={20} className="text-[#EFF4FF]" /></a>
    </div>
  )
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [pool, setPool] = useState<PoolState | null>(null)
  const [vaults, setVaults] = useState<Vault[]>([])
  const [txPending, setTxPending] = useState(false)
  const [tab, setTab] = useState<'pool' | 'vaults'>('pool')

  const tg = (window as any).Telegram?.WebApp
  const userId = tg?.initDataUnsafe?.user?.id?.toString() ?? 'demo'
  const chatId = new URLSearchParams(window.location.search).get('chatId') ?? '0'

  useEffect(() => {
    tg?.ready(); tg?.expand()
    load()
    const t = setInterval(load, 15_000)
    return () => clearInterval(t)
  }, [])

  async function load() {
    const [p, v] = await Promise.all([
      fetch(`${BOT_API}/pool/${chatId}`).then(r => r.json()).catch(() => null),
      fetch(`${EARN_API}/v1/earn/vaults?chainId=8453&asset=USDC&sortBy=apy&minTvlUsd=1000000&limit=3`)
        .then(r => r.json()).then(d => d.data ?? []).catch(() => []),
    ])
    if (p) setPool(p)
    setVaults(v)
  }

  async function castVote(i: number) {
    await fetch(`${BOT_API}/vote`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, userId, vaultIndex: i }),
    })
    tg?.HapticFeedback?.impactOccurred('light')
    load()
  }

  async function executeDeposit() {
    setTxPending(true)
    tg?.HapticFeedback?.impactOccurred('medium')
    try {
      const r = await fetch(`${BOT_API}/execute`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId }),
      }).then(r => r.json())
      if (r.txHash) { tg?.HapticFeedback?.notificationOccurred('success'); tg?.showAlert(`Deposited! Tx: ${r.txHash.slice(0, 10)}...`); load() }
    } catch { tg?.showAlert('Transaction failed. Check pool wallet balance.') }
    finally { setTxPending(false) }
  }

  const vote = pool?.vote
  const totalVotes = vote?.options.reduce((s, o) => s + o.votes, 0) ?? 0
  const myVote = vote?.options.findIndex(o => o.voters.includes(userId)) ?? -1
  const secondsLeft = vote ? Math.max(0, Math.floor((vote.endsAt - Date.now()) / 1000)) : 0

  return (
    <div className="bg-[#010828] text-[#EFF4FF] min-h-screen overflow-x-hidden">

      {/* ── SECTION 1: HERO ─────────────────────────────────────────────────── */}
      <section className="relative min-h-screen rounded-b-[32px] overflow-hidden">
        <Video src={VIDEOS.hero} />
        <div className="absolute inset-0 bg-[#010828]/40" />

        {/* Navbar */}
        <div className="relative z-10 max-w-[1831px] mx-auto px-6 pt-6 flex items-center justify-between">
          <span className="font-[Anton] text-base uppercase tracking-widest text-[#EFF4FF]">MiniDAO.Yield</span>

          <nav className="liquid-glass hidden lg:flex rounded-[28px] px-[52px] py-[24px] gap-10">
            {['Home', 'How It Works', 'Vaults', 'Pool', 'Contact'].map(l => (
              <a key={l} href="#" className="font-[Anton] text-[13px] uppercase text-[#EFF4FF] hover:text-[#6FFF00] transition-colors">{l}</a>
            ))}
          </nav>

          {/* Desktop social */}
          <div className="hidden lg:flex flex-col gap-3">
            <SocialIcons />
          </div>
        </div>

        {/* Hero content */}
        <div className="relative z-10 max-w-[1831px] mx-auto px-6 flex flex-col justify-center min-h-[80vh] lg:ml-32">
          <div className="relative inline-block max-w-[780px]">
            <h1 className="font-[Anton] text-[40px] sm:text-[60px] md:text-[75px] lg:text-[90px] uppercase leading-[1.05] lg:leading-[1] text-[#EFF4FF]">
              Group yield.<br />Zero trust<br />required.
            </h1>
            <span className="absolute -right-4 top-4 font-[Condiment] text-[24px] sm:text-[36px] md:text-[48px] text-[#6FFF00] mix-blend-exclusion opacity-90 -rotate-1 select-none">
              Dao yield
            </span>
          </div>

          <p className="font-mono text-sm uppercase text-[#EFF4FF]/70 mt-6 max-w-sm">
            Your Telegram group votes. LI.FI Composer deposits. One transaction. No admin keys.
          </p>

          {/* Mobile social */}
          <div className="flex lg:hidden mt-8">
            <SocialIcons />
          </div>
        </div>
      </section>

      {/* ── SECTION 2: ABOUT ────────────────────────────────────────────────── */}
      <section className="relative min-h-screen overflow-hidden">
        <Video src={VIDEOS.about} />
        <div className="absolute inset-0 bg-[#010828]/50" />

        <div className="relative z-10 max-w-[1831px] mx-auto px-6 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-start">
            {/* Left heading */}
            <div className="relative">
              <h2 className="font-[Anton] text-[32px] sm:text-[48px] lg:text-[60px] uppercase text-[#EFF4FF] leading-tight">
                Hello!<br />I'm MiniDAO
              </h2>
              <span className="absolute -bottom-2 right-0 font-[Condiment] text-[36px] lg:text-[68px] text-[#6FFF00] mix-blend-exclusion rotate-1 select-none">
                Yield
              </span>
            </div>

            {/* Right description */}
            <p className="font-mono text-[14px] lg:text-[16px] uppercase text-[#EFF4FF] max-w-[266px] mt-4">
              A trustless group savings primitive. Vote in Telegram. Earn yield on-chain. No single point of failure.
            </p>
          </div>

          {/* How it works row */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Vote', desc: 'Group types /pool 500. Bot shows top 3 USDC vaults from LI.FI Earn API. Members vote with buttons.' },
              { step: '02', title: 'Execute', desc: 'LI.FI Composer builds one transaction: approve + deposit. Pool wallet signs. Done.' },
              { step: '03', title: 'Earn', desc: 'Weekly earnings posted to the group. Check /status anytime. Open the dashboard for live APY.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="liquid-glass rounded-[24px] p-6">
                <div className="font-[Condiment] text-[#6FFF00] text-4xl mb-2">{step}</div>
                <div className="font-[Anton] text-xl uppercase text-[#EFF4FF] mb-3">{title}</div>
                <p className="font-mono text-xs uppercase text-[#EFF4FF]/70">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 3: VAULT GRID (pool dashboard) ──────────────────────────── */}
      <section className="bg-[#010828] py-16 lg:py-24">
        <div className="max-w-[1831px] mx-auto px-6">

          {/* Header row */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
            <h2 className="font-[Anton] text-[32px] sm:text-[48px] lg:text-[60px] uppercase text-[#EFF4FF] leading-tight">
              Live yield<br />
              <span className="ml-12 lg:ml-32">
                <span className="font-[Condiment] text-[#6FFF00]">Vault </span>
                <span>picks</span>
              </span>
            </h2>

            {/* Tab switcher */}
            <div className="flex gap-3">
              {(['pool', 'vaults'] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`font-[Anton] text-sm uppercase px-6 py-3 rounded-full transition-colors ${tab === t ? 'bg-[#6FFF00] text-[#010828]' : 'liquid-glass text-[#EFF4FF] hover:bg-white/10'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {tab === 'vaults' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(vaults.length ? vaults : [{} as Vault, {} as Vault, {} as Vault]).map((v, i) => (
                <div key={i} className="liquid-glass rounded-[32px] p-[18px] hover:bg-white/10 transition-colors">
                  {/* Video square */}
                  <div className="relative pb-[100%] rounded-[24px] overflow-hidden mb-4">
                    <Video src={[VIDEOS.card1, VIDEOS.card2, VIDEOS.card3][i]} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#010828]/60 to-transparent" />
                  </div>

                  {/* Info bar */}
                  <div className="liquid-glass rounded-[20px] px-5 py-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-[11px] text-[#EFF4FF]/70 uppercase">APY</div>
                      <div className="font-[Anton] text-base text-[#EFF4FF]">
                        {v?.analytics ? `${fmt(v.analytics.apy.total)}%` : '--'}
                      </div>
                      <div className="font-mono text-[10px] text-[#EFF4FF]/50 uppercase mt-1">
                        {v?.name ?? 'Loading...'} · {v?.protocol?.name ?? ''}
                      </div>
                    </div>
                    <button className="w-12 h-12 rounded-full bg-gradient-to-br from-[#b724ff] to-[#7c3aed] flex items-center justify-center shadow-lg shadow-purple-500/50 hover:scale-110 transition-transform flex-shrink-0">
                      <ChevronRight size={18} className="text-white" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'pool' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pool balance card */}
              <div className="liquid-glass rounded-[32px] p-8">
                <div className="font-mono text-xs uppercase text-[#EFF4FF]/50 mb-2">Pool Balance</div>
                <div className="font-[Anton] text-[48px] text-[#EFF4FF]">{fmtUsd(pool?.balance ?? '0')}</div>
                <div className="font-mono text-xs uppercase text-[#EFF4FF]/50 mt-1">USDC · Base Chain</div>

                {pool?.activeVault && (
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <div className="font-mono text-xs uppercase text-[#EFF4FF]/50 mb-1">Active Position</div>
                    <div className="font-[Anton] text-xl text-[#6FFF00]">{pool.activeVault.name}</div>
                    <div className="font-mono text-sm text-[#EFF4FF]/70 mt-1">
                      {fmt(pool.activeVault.analytics.apy.total)}% APY · {pool.activeVault.protocol.name}
                    </div>
                    <div className="font-mono text-sm text-[#EFF4FF] mt-2">
                      Est. weekly: <span className="text-[#6FFF00]">${weeklyEst(pool.activeBalance, pool.activeVault.analytics.apy.total)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Vote card */}
              <div className="liquid-glass rounded-[32px] p-8">
                {vote ? (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <div className="font-[Anton] text-xl uppercase text-[#EFF4FF]">Active Vote</div>
                      <div className="liquid-glass rounded-full px-4 py-1 font-mono text-xs text-[#FFB74D]">
                        {secondsLeft > 0 ? `${secondsLeft}s left` : 'Closing'}
                      </div>
                    </div>
                    <div className="font-mono text-xs uppercase text-[#EFF4FF]/50 mb-4">
                      Deposit ${vote.amount} USDC · {totalVotes} votes cast
                    </div>

                    <div className="space-y-4">
                      {vote.options.map((opt, i) => {
                        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0
                        const isMe = myVote === i
                        return (
                          <div key={i}>
                            <div className="flex justify-between mb-1">
                              <span className={`font-[Anton] text-sm uppercase ${isMe ? 'text-[#6FFF00]' : 'text-[#EFF4FF]'}`}>
                                {isMe ? '✓ ' : ''}{opt.vault.name}
                              </span>
                              <span className="font-mono text-xs text-[#EFF4FF]/60">{fmt(opt.vault.analytics.apy.total)}% · {opt.votes}v</span>
                            </div>
                            <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-2">
                              <div className="h-full bg-gradient-to-r from-[#6FFF00] to-[#4CAF50] transition-all duration-500" style={{ width: `${pct}%` }} />
                            </div>
                            <button onClick={() => castVote(i)}
                              className={`w-full py-2 rounded-xl font-[Anton] text-xs uppercase transition-colors ${isMe ? 'bg-[#6FFF00]/20 text-[#6FFF00]' : 'liquid-glass text-[#EFF4FF] hover:bg-white/10'}`}>
                              {isMe ? 'Voted' : `Vote ${opt.vault.protocol.name}`}
                            </button>
                          </div>
                        )
                      })}
                    </div>

                    {secondsLeft === 0 && totalVotes > 0 && (
                      <button onClick={executeDeposit} disabled={txPending}
                        className="mt-6 w-full py-4 rounded-2xl bg-[#6FFF00] text-[#010828] font-[Anton] text-sm uppercase hover:bg-[#6FFF00]/90 transition-colors disabled:opacity-50">
                        {txPending ? 'Executing via LI.FI Composer...' : 'Execute Deposit'}
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-center">
                    <div className="font-[Condiment] text-[#6FFF00] text-5xl mb-4">Ready</div>
                    <div className="font-[Anton] text-lg uppercase text-[#EFF4FF] mb-2">No Active Vote</div>
                    <div className="font-mono text-xs uppercase text-[#EFF4FF]/50">
                      Type /pool 500 in your Telegram group to start
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── SECTION 4: CTA ──────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <Video src={VIDEOS.cta} cover={false} />

        {/* Text overlay */}
        <div className="absolute inset-0 flex items-center justify-end lg:pr-[20%] lg:pl-[15%] px-6">
          <div className="relative text-right">
            <span className="absolute -top-8 left-0 font-[Condiment] text-[17px] sm:text-[36px] lg:text-[68px] text-[#6FFF00] mix-blend-exclusion select-none">
              Go beyond
            </span>
            <h2 className="font-[Anton] text-[16px] sm:text-[32px] lg:text-[60px] uppercase text-[#EFF4FF] leading-tight">
              <span className="block mb-4 lg:mb-12">Join us.</span>
              Earn together.<br />
              Trust no one.<br />
              Follow the yield.
            </h2>
          </div>
        </div>

        {/* Bottom-left social */}
        <div className="absolute left-[8%] bottom-[12%] lg:bottom-[20%]">
          <div className="liquid-glass rounded-[0.5rem] lg:rounded-[1.25rem] overflow-hidden">
            <a href="mailto:tasfiac29@gmail.com"
              className="flex items-center gap-3 px-4 py-4 lg:px-6 lg:py-5 border-b border-white/10 hover:bg-white/10 transition-colors w-[14vw] sm:w-[14.375rem] md:w-[10.78125rem] lg:w-[16.77rem]">
              <Mail size={18} className="text-[#EFF4FF] flex-shrink-0" />
              <span className="font-mono text-[10px] uppercase text-[#EFF4FF]/70 hidden sm:block truncate">tasfiac29@gmail.com</span>
            </a>
            <a href="https://x.com" target="_blank" rel="noreferrer"
              className="flex items-center gap-3 px-4 py-4 lg:px-6 lg:py-5 border-b border-white/10 hover:bg-white/10 transition-colors w-[14vw] sm:w-[14.375rem] md:w-[10.78125rem] lg:w-[16.77rem]">
              <ExternalLink size={18} className="text-[#EFF4FF] flex-shrink-0" />
              <span className="font-mono text-[10px] uppercase text-[#EFF4FF]/70 hidden sm:block">Twitter / X</span>
            </a>
            <a href="https://github.com/Tasfia-17/minidao" target="_blank" rel="noreferrer"
              className="flex items-center gap-3 px-4 py-4 lg:px-6 lg:py-5 hover:bg-white/10 transition-colors w-[14vw] sm:w-[14.375rem] md:w-[10.78125rem] lg:w-[16.77rem]">
              <GitBranch size={18} className="text-[#EFF4FF] flex-shrink-0" />
              <span className="font-mono text-[10px] uppercase text-[#EFF4FF]/70 hidden sm:block">Tasfia-17/minidao</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#010828] border-t border-white/5 py-8 px-6">
        <div className="max-w-[1831px] mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <span className="font-[Anton] text-sm uppercase text-[#EFF4FF]/40">MiniDAO Yield · DeFi Mullet Hackathon 1</span>
          <span className="font-mono text-xs uppercase text-[#EFF4FF]/30">Built with LI.FI Earn API · Base Chain</span>
          <a href="https://github.com/Tasfia-17/minidao" target="_blank" rel="noreferrer"
            className="font-mono text-xs uppercase text-[#6FFF00]/60 hover:text-[#6FFF00] transition-colors">
            github.com/Tasfia-17/minidao
          </a>
        </div>
      </footer>
    </div>
  )
}
