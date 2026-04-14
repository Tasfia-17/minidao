export default function About() {
  return (
    <div className="p-4 space-y-4">
      {/* Hero */}
      <div className="relative rounded-[24px] overflow-hidden min-h-[200px]">
        <video src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_045634_e1c98c76-1265-4f5c-882a-4276f2080894.mp4"
          autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-[#010828]/60" />
        <div className="relative z-10 p-6 flex flex-col justify-end h-full min-h-[200px]">
          <div className="font-[Condiment] text-[#6FFF00] text-3xl mb-1">Group yield</div>
          <div className="font-[Anton] text-2xl uppercase text-[#EFF4FF]">Zero trust required.</div>
        </div>
      </div>

      {/* Problem */}
      <div className="liquid-glass rounded-[24px] p-6">
        <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-3">The Problem</div>
        <p className="font-mono text-xs uppercase text-[#EFF4FF]/60 leading-relaxed">
          Every crypto group chat eventually has this conversation: "We should pool our USDC and earn yield." Then silence. Because someone has to hold the keys. That person is a rug risk.
        </p>
      </div>

      {/* How it works */}
      <div className="font-[Anton] text-base uppercase text-[#EFF4FF] px-1">How It Works</div>
      {[
        { n: '01', title: 'Vote', desc: 'Type /pool 500 in your group. Bot shows top 3 USDC vaults from LI.FI Earn API. Members vote.' },
        { n: '02', title: 'Execute', desc: 'LI.FI Composer builds one transaction: approve + deposit. Pool wallet signs. Done.' },
        { n: '03', title: 'Earn', desc: 'Weekly earnings posted to the group. Check /status anytime. Open this dashboard for live APY.' },
      ].map(({ n, title, desc }) => (
        <div key={n} className="liquid-glass rounded-[24px] p-5 flex gap-4">
          <div className="font-[Condiment] text-[#6FFF00] text-4xl leading-none flex-shrink-0">{n}</div>
          <div>
            <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-1">{title}</div>
            <div className="font-mono text-xs uppercase text-[#EFF4FF]/50 leading-relaxed">{desc}</div>
          </div>
        </div>
      ))}

      {/* Tech */}
      <div className="liquid-glass rounded-[24px] p-6">
        <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-3">Built With</div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Earn Data API', val: 'earn.li.fi', color: '#90CAF9' },
            { label: 'Composer', val: 'li.quest', color: '#CE93D8' },
            { label: 'Chain', val: 'Base', color: '#6FFF00' },
            { label: 'Protocols', val: '20+', color: '#FFB74D' },
          ].map(({ label, val, color }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3">
              <div className="font-mono text-[10px] uppercase text-[#EFF4FF]/40 mb-1">{label}</div>
              <div className="font-[Anton] text-sm" style={{ color }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className="liquid-glass rounded-[24px] p-6 space-y-3">
        <div className="font-[Anton] text-base uppercase text-[#EFF4FF] mb-1">Contact</div>
        <a href="mailto:tasfiac29@gmail.com" className="flex items-center gap-3 font-mono text-xs text-[#EFF4FF]/60 hover:text-[#6FFF00] transition-colors">
          <span className="text-[#6FFF00]">@</span> tasfiac29@gmail.com
        </a>
        <a href="https://github.com/Tasfia-17/minidao" target="_blank" rel="noreferrer" className="flex items-center gap-3 font-mono text-xs text-[#EFF4FF]/60 hover:text-[#6FFF00] transition-colors">
          <span className="text-[#6FFF00]">{'</>'}</span> github.com/Tasfia-17/minidao
        </a>
        <div className="pt-2 border-t border-white/5">
          <div className="font-mono text-[10px] uppercase text-[#EFF4FF]/20">DeFi Mullet Hackathon #1 · LI.FI</div>
        </div>
      </div>
    </div>
  )
}
