import { useEffect, useState } from 'react'
import Landing from './Landing'
import Pool, { PoolState } from './pages/Pool'
import Vaults from './pages/Vaults'
import About from './pages/About'

interface Vault {
  address: string; name: string; protocol: { name: string; url: string }
  chainId: number; network: string; tags: string[]
  analytics: { apy: { total: number; base: number; reward: number | null }; apy30d: number | null; tvl: { usd: string } }
}

const BOT_API = (import.meta as any).env?.VITE_BOT_API_URL ?? 'http://localhost:3001'
const EARN_API = 'https://earn.li.fi'
type Page = 'pool' | 'vaults' | 'about'

export default function App() {
  const [showApp, setShowApp] = useState(false)
  const [page, setPage] = useState<Page>('pool')
  const [pool, setPool] = useState<PoolState | null>(null)
  const [vaults, setVaults] = useState<Vault[]>([])
  const [loading, setLoading] = useState(true)

  const tg = (window as any).Telegram?.WebApp
  const userId = tg?.initDataUnsafe?.user?.id?.toString() ?? 'demo'
  const chatId = new URLSearchParams(window.location.search).get('chatId') ?? '0'

  // If opened from Telegram (has chatId), skip landing and go straight to app
  useEffect(() => {
    tg?.ready(); tg?.expand()
    if (chatId !== '0') setShowApp(true)
    load()
    const t = setInterval(load, 15_000)
    return () => clearInterval(t)
  }, [])

  async function load() {
    const [p, v] = await Promise.all([
      fetch(`${BOT_API}/pool/${chatId}`).then(r => r.json()).catch(() => null),
      fetch(`${EARN_API}/v1/earn/vaults?chainId=8453&asset=USDC&sortBy=apy&minTvlUsd=1000000&limit=5`)
        .then(r => r.json()).then(d => d.data ?? []).catch(() => []),
    ])
    if (p) setPool(p)
    setVaults(v)
    setLoading(false)
  }

  // Landing page
  if (!showApp) return <Landing onOpenApp={() => setShowApp(true)} />

  // Dashboard
  return (
    <div className="bg-[#010828] text-[#EFF4FF] min-h-screen flex flex-col">
      {/* Header */}
      <div className="liquid-glass sticky top-0 z-20 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setShowApp(false)} className="font-[Anton] text-base uppercase tracking-widest text-[#EFF4FF] hover:text-[#6FFF00] transition-colors">
            MiniDAO Yield
          </button>
          <div className="font-[Condiment] text-[#6FFF00] text-lg">trustless</div>
        </div>
        <div className="flex gap-2">
          {(['pool', 'vaults', 'about'] as Page[]).map(n => (
            <button key={n} onClick={() => setPage(n)}
              className={`flex-1 py-2 rounded-xl font-[Anton] text-xs uppercase transition-colors ${page === n ? 'bg-[#6FFF00] text-[#010828]' : 'liquid-glass text-[#EFF4FF]/70 hover:bg-white/10'}`}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-6">
        {page === 'pool' && <Pool pool={pool} chatId={chatId} userId={userId} onRefresh={load} tg={tg} />}
        {page === 'vaults' && <Vaults vaults={vaults} loading={loading} />}
        {page === 'about' && <About />}
      </div>

      <div className="px-4 py-3 border-t border-white/5 text-center">
        <div className="font-mono text-[9px] uppercase text-[#EFF4FF]/20">Built with LI.FI Earn API · DeFi Mullet Hackathon 1</div>
      </div>
    </div>
  )
}
