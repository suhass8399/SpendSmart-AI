import { Link, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useStore } from '../context/Store'
import { AI_TOOLS } from '../components/TopNav'
import { fmt } from '../lib/format'

const STEPS = [
  ['Step 1', 'Log your spending', 'Add transactions by hand, or snap a receipt and let the scanner fill in the amount, date and category.'],
  ['Step 2', 'See the full picture', 'Track balance, budgets and bills, then get a 12-month-style forecast and alerts for unusual spending.'],
  ['Step 3', 'Act on smart advice', 'Ask the advisor, test what-ifs, cancel forgotten subscriptions and hit your goals sooner.']
]

export default function Home() {
  const { stats, tx, loadDemo } = useStore()
  const nav = useNavigate()
  const demo = () => { loadDemo(); nav('/dashboard') }
  const pct = stats.budget > 0 ? Math.min(100, Math.round((stats.expense / stats.budget) * 100)) : 0
  return (
    <div className="space-y-12">
      <section className="relative grid items-center gap-8 pt-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="relative z-10">
          <h1 className="text-5xl font-extrabold leading-[1.05] text-slate-100 sm:text-6xl">Spend smart.<br />Save more.</h1>
          <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-slate-300"><b className="text-white">Money-aware living</b> means choosing what you spend on by what it really costs you, not by habit. SpendSmart AI measures your whole month against a realistic <b className="text-white">budget</b>.</p>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300">Log spending manually or from a <b className="text-white">receipt photo</b>, see where it goes, and apply <b className="text-white">smart savings</b> tailored to your own habits.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={tx.length ? '/dashboard' : '/transactions'} className="btn-primary !px-8 !py-3.5">{tx.length ? 'Open dashboard' : 'Start tracking'}</Link>
            <button onClick={demo} className="btn-ghost !py-3.5"><Sparkles size={15} />Try sample data</button>
          </div>
        </div>
        <div className="relative mx-auto h-[300px] w-full max-w-xl sm:h-[380px]" aria-hidden="true">
          <div className="card absolute left-0 top-[22%] z-0 w-44 !rounded-3xl !bg-ink-800/70 !p-5">
            <p className="text-xs text-slate-400">Safe to spend</p>
            <p className="num mt-1 text-3xl font-extrabold text-white">{fmt(stats.safe)}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-amber to-rose" style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-xs text-slate-400">{stats.budget > 0 ? `${pct}% of budget used` : 'Set a budget to track'}</p>
          </div>
          <div className="sphere absolute right-0 top-0 z-10 h-[270px] w-[270px] animate-float sm:h-[360px] sm:w-[360px]" />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {STEPS.map(([s, t, d]) => (
          <div key={s} className="card !rounded-[1.6rem] !p-6 transition hover:border-mint/40 hover:bg-white/[.07]">
            <p className="text-xs text-slate-400">{s}</p>
            <h2 className="mt-1 text-lg font-bold text-slate-100">{t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{d}</p>
          </div>))}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold text-white">AI tools</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {AI_TOOLS.map(({ to, label, desc, icon: I }) => (
            <Link key={to} to={to} className="card group !rounded-3xl !p-4 transition hover:-translate-y-0.5 hover:border-mint/40 hover:bg-white/[.07]">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-mint/25 to-iris/25 text-mint transition group-hover:scale-110"><I size={18} /></span>
              <p className="mt-3 text-sm font-bold text-white">{label}</p><p className="text-xs text-slate-400">{desc}</p>
            </Link>))}
        </div>
      </section>
    </div>
  )
}
