interface Vault {
  address: string; name: string; protocol: { name: string; url: string }
  chainId: number; network: string
  analytics: { apy: { total: number; base: number; reward: number | null }; apy30d: number | null; tvl: { usd: string } }
  tags: string[]
}

const fmt = (n: number, d = 2) => n.toFixed(d)
const tvlM = (v: Vault) => fmt(Number(v.analytics.tvl.usd) / 1_000_000, 1)

export default function Vaults({ vaults, loading }: { vaults: Vault[]; loading: boolean }) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center mb-2">
        <div className="font-[Anton] text-lg uppercase text-[#EFF4FF]">Live Vaults</div>
        <div className="font-mono text-[10px] uppercase text-[#EFF4FF]/40">Refreshes every 15s</div>
      </div>

      {loading && vaults.length === 0 ? (
        <div className="liquid-glass rounded-[24px] p-8 text-center">
          <div className="font-[Condiment] text-[#6FFF00] text-4xl mb-2">Loading</div>
          <div className="font-mono text-xs text-[#EFF4FF]/40">Fetching from LI.FI Earn API...</div>
        </div>
      ) : vaults.map((v, i) => (
        <div key={v.address} className="liquid-glass rounded-[24px] p-5 hover:bg-white/5 transition-colors">
          <div className="flex justify-between items-start">
            <div className="flex-1 min-w-0 mr-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[10px] text-[#EFF4FF]/40">#{i + 1}</span>
                <span className="font-[Anton] text-base uppercase text-[#EFF4FF] truncate">{v.name}</span>
              </div>
              <div className="font-mono text-xs text-[#EFF4FF]/60">{v.protocol.name} · {v.network}</div>
              <div className="flex gap-2 mt-2 flex-wrap">
                {v.tags.slice(0, 2).map(t => (
                  <span key={t} className="font-mono text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/5 text-[#EFF4FF]/50">{t}</span>
                ))}
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="font-[Anton] text-2xl text-[#6FFF00]">{fmt(v.analytics.apy.total)}%</div>
              <div className="font-mono text-[10px] text-[#EFF4FF]/40">APY</div>
              {v.analytics.apy30d && (
                <div className="font-mono text-[10px] text-[#EFF4FF]/30 mt-0.5">30d: {fmt(v.analytics.apy30d)}%</div>
              )}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-white/5 flex justify-between">
            <div className="font-mono text-[10px] text-[#EFF4FF]/40">TVL</div>
            <div className="font-mono text-[10px] text-[#EFF4FF]/60">${tvlM(v)}M</div>
          </div>
          {v.analytics.apy.reward && (
            <div className="mt-1 flex justify-between">
              <div className="font-mono text-[10px] text-[#EFF4FF]/40">Rewards</div>
              <div className="font-mono text-[10px] text-[#6FFF00]/70">+{fmt(v.analytics.apy.reward)}%</div>
            </div>
          )}
        </div>
      ))}

      <div className="text-center pt-2">
        <div className="font-mono text-[10px] uppercase text-[#EFF4FF]/20">Powered by LI.FI Earn API · earn.li.fi</div>
      </div>
    </div>
  )
}
