const VIDEOS = {
  hero: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_045634_e1c98c76-1265-4f5c-882a-4276f2080894.mp4',
  about: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_151551_992053d1-3d3e-4b8c-abac-45f22158f411.mp4',
  cta: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055729_72d66327-b59e-4ae9-bb70-de6ccb5ecdb0.mp4',
  card1: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_053923_22c0a6a5-313c-474c-85ff-3b50d25e944a.mp4',
  card2: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_054411_511c1b7a-fb2f-42ef-bf6c-32c0b1a06e79.mp4',
  card3: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055427_ac7035b5-9f3b-4289-86fc-941b2432317d.mp4',
}

function Vid({ src, cover = true }: { src: string; cover?: boolean }) {
  return <video src={src} autoPlay loop muted playsInline
    className={cover ? 'absolute inset-0 w-full h-full object-cover' : 'w-full h-auto block'} />
}

export default function Landing({ onOpenApp }: { onOpenApp: () => void }) {
  return (
    <div className="bg-[#010828] text-[#EFF4FF]">

      {/* SECTION 1: HERO */}
      <section className="relative min-h-screen rounded-b-[32px] overflow-hidden">
        <Vid src={VIDEOS.hero} />
        <div className="absolute inset-0 bg-[#010828]/40" />

        {/* Navbar */}
        <div className="relative z-10 max-w-[1831px] mx-auto px-6 pt-6 flex items-center justify-between">
          <span className="font-[Anton] text-base uppercase tracking-widest">MiniDAO.Yield</span>
          <nav className="liquid-glass hidden lg:flex rounded-[28px] px-[52px] py-[24px] gap-10">
            {['Home','How It Works','Vaults','Pool','Contact'].map(l => (
              <a key={l} href="#" className="font-[Anton] text-[13px] uppercase hover:text-[#6FFF00] transition-colors">{l}</a>
            ))}
          </nav>
          <div className="hidden lg:flex flex-col gap-3">
            <a href="mailto:tasfiac29@gmail.com" className="liquid-glass w-14 h-14 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors">
              <span className="text-sm">@</span>
            </a>
            <a href="https://github.com/Tasfia-17/minidao" target="_blank" rel="noreferrer" className="liquid-glass w-14 h-14 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors">
              <span className="text-sm font-mono">gh</span>
            </a>
          </div>
        </div>

        {/* Hero content */}
        <div className="relative z-10 max-w-[1831px] mx-auto px-6 flex flex-col justify-center min-h-[80vh] lg:ml-32">
          <div className="relative inline-block max-w-[780px]">
            <h1 className="font-[Anton] text-[40px] sm:text-[60px] md:text-[75px] lg:text-[90px] uppercase leading-[1.05] lg:leading-[1]">
              Group yield.<br />Zero trust<br />required.
            </h1>
            <span className="absolute -right-4 top-4 font-[Condiment] text-[24px] sm:text-[48px] text-[#6FFF00] mix-blend-exclusion opacity-90 -rotate-1 select-none">
              Dao yield
            </span>
          </div>
          <p className="font-mono text-sm uppercase text-[#EFF4FF]/70 mt-6 max-w-sm">
            Your Telegram group votes. LI.FI Composer deposits. One transaction. No admin keys.
          </p>
          <button onClick={onOpenApp}
            className="mt-8 self-start px-8 py-4 bg-[#6FFF00] text-[#010828] font-[Anton] text-sm uppercase rounded-2xl hover:bg-[#6FFF00]/90 transition-colors">
            Open Dashboard
          </button>
        </div>
      </section>

      {/* SECTION 2: ABOUT */}
      <section className="relative min-h-screen overflow-hidden">
        <Vid src={VIDEOS.about} />
        <div className="absolute inset-0 bg-[#010828]/50" />
        <div className="relative z-10 max-w-[1831px] mx-auto px-6 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-start">
            <div className="relative">
              <h2 className="font-[Anton] text-[32px] sm:text-[48px] lg:text-[60px] uppercase leading-tight">
                Hello!<br />I'm MiniDAO
              </h2>
              <span className="absolute -bottom-2 right-0 font-[Condiment] text-[36px] lg:text-[68px] text-[#6FFF00] mix-blend-exclusion rotate-1 select-none">Yield</span>
            </div>
            <p className="font-mono text-[14px] lg:text-[16px] uppercase text-[#EFF4FF] max-w-[266px] mt-4">
              A trustless group savings primitive. Vote in Telegram. Earn yield on-chain. No single point of failure.
            </p>
          </div>
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              { n: '01', t: 'Vote', d: 'Type /pool 500. Bot shows top 3 USDC vaults from LI.FI Earn API. Members vote with buttons.' },
              { n: '02', t: 'Execute', d: 'LI.FI Composer builds one transaction: approve + deposit. Pool wallet signs. Done.' },
              { n: '03', t: 'Earn', d: 'Weekly earnings posted to the group. Open the dashboard for live APY and positions.' },
            ].map(({ n, t, d }) => (
              <div key={n} className="liquid-glass rounded-[24px] p-6">
                <div className="font-[Condiment] text-[#6FFF00] text-4xl mb-2">{n}</div>
                <div className="font-[Anton] text-xl uppercase mb-3">{t}</div>
                <p className="font-mono text-xs uppercase text-[#EFF4FF]/50 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: VAULT GRID */}
      <section className="bg-[#010828] py-16 lg:py-24">
        <div className="max-w-[1831px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
            <h2 className="font-[Anton] text-[32px] sm:text-[48px] lg:text-[60px] uppercase leading-tight">
              Collection of<br />
              <span className="ml-12 lg:ml-32">
                <span className="font-[Condiment] text-[#6FFF00]">Vault </span>picks
              </span>
            </h2>
            <div>
              <div className="font-[Anton] text-[32px] lg:text-[60px] uppercase">See all</div>
              <div className="h-[6px] lg:h-[10px] w-full bg-[#6FFF00] mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { src: VIDEOS.card1, score: '8.7/10', label: 'Morpho USDC' },
              { src: VIDEOS.card2, score: '9.0/10', label: 'Aave V3' },
              { src: VIDEOS.card3, score: '8.2/10', label: 'Euler V2' },
            ].map(({ src, score, label }) => (
              <div key={score} className="liquid-glass rounded-[32px] p-[18px] hover:bg-white/10 transition-colors">
                <div className="relative pb-[100%] rounded-[24px] overflow-hidden mb-4">
                  <Vid src={src} />
                </div>
                <div className="liquid-glass rounded-[20px] px-5 py-4 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[11px] text-[#EFF4FF]/70 uppercase">Rarity Score</div>
                    <div className="font-[Anton] text-base">{score}</div>
                    <div className="font-mono text-[10px] text-[#EFF4FF]/40 mt-1">{label}</div>
                  </div>
                  <button onClick={onOpenApp} className="w-12 h-12 rounded-full bg-gradient-to-br from-[#b724ff] to-[#7c3aed] flex items-center justify-center shadow-lg shadow-purple-500/50 hover:scale-110 transition-transform">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: CTA */}
      <section className="relative overflow-hidden">
        <Vid src={VIDEOS.cta} cover={false} />
        <div className="absolute inset-0 flex items-center justify-end lg:pr-[20%] lg:pl-[15%] px-6">
          <div className="relative text-right">
            <span className="absolute -top-8 left-0 font-[Condiment] text-[17px] sm:text-[68px] text-[#6FFF00] mix-blend-exclusion select-none">Go beyond</span>
            <h2 className="font-[Anton] text-[16px] sm:text-[32px] lg:text-[60px] uppercase leading-tight">
              <span className="block mb-4 lg:mb-12">Join us.</span>
              Earn together.<br />Trust no one.<br />Follow the yield.
            </h2>
            <button onClick={onOpenApp}
              className="mt-6 px-8 py-4 bg-[#6FFF00] text-[#010828] font-[Anton] text-sm uppercase rounded-2xl hover:bg-[#6FFF00]/90 transition-colors">
              Open Dashboard
            </button>
          </div>
        </div>
        {/* Bottom-left social */}
        <div className="absolute left-[8%] bottom-[12%] lg:bottom-[20%]">
          <div className="liquid-glass rounded-[0.5rem] lg:rounded-[1.25rem] overflow-hidden">
            {[
              { href: 'mailto:tasfiac29@gmail.com', label: 'tasfiac29@gmail.com' },
              { href: 'https://x.com', label: 'Twitter / X' },
              { href: 'https://github.com/Tasfia-17/minidao', label: 'Tasfia-17/minidao' },
            ].map(({ href, label }, i, arr) => (
              <a key={href} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer"
                className={`flex items-center gap-3 px-4 py-4 lg:px-6 lg:py-5 hover:bg-white/10 transition-colors w-[14vw] sm:w-[14.375rem] md:w-[10.78125rem] lg:w-[16.77rem] ${i < arr.length - 1 ? 'border-b border-white/10' : ''}`}>
                <span className="font-mono text-[10px] uppercase text-[#EFF4FF]/70 hidden sm:block truncate">{label}</span>
              </a>
            ))}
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
