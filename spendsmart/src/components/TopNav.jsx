import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Search, Menu, X, ChevronDown, RotateCcw, Sparkles, LineChart, AlertTriangle, FlaskConical,
  Lightbulb, HeartPulse, RefreshCcw, Target, Flame, ScanLine
} from 'lucide-react'
import { useStore } from '../context/Store'

const main = [
  { to: '/', label: 'Home' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budget', label: 'Budget' },
  { to: '/safe-to-spend', label: 'Safe to Spend' },
  { to: '/settlements', label: 'Settlements' }
]
export const AI_TOOLS = [
  { to: '/advisor', label: 'AI Advisor', desc: 'Ask “can I afford it?”', icon: Sparkles },
  { to: '/forecast', label: 'Expense Forecast', desc: 'Next month’s spending', icon: LineChart },
  { to: '/unusual', label: 'Unusual Spending', desc: 'Spot sudden spikes', icon: AlertTriangle },
  { to: '/simulator', label: 'What-If Simulator', desc: 'Test a decision first', icon: FlaskConical },
  { to: '/savings', label: 'Smart Savings', desc: 'Realistic ways to save', icon: Lightbulb },
  { to: '/health', label: 'Health Score', desc: 'Your score out of 100', icon: HeartPulse },
  { to: '/subscriptions', label: 'Subscriptions', desc: 'Find forgotten payments', icon: RefreshCcw },
  { to: '/goals', label: 'Goals', desc: 'Laptop, bike, phone…', icon: Target },
  { to: '/challenges', label: 'No-Spend Challenge', desc: '7 & 30-day streaks', icon: Flame },
  { to: '/scan', label: 'Receipt Scanner', desc: 'Photo to transaction', icon: ScanLine }
]

export default function TopNav() {
  const { resetAll } = useStore()
  const loc = useLocation(), nav = useNavigate()
  const [menu, setMenu] = useState(false), [mobile, setMobile] = useState(false), [confirm, setConfirm] = useState(false), [q, setQ] = useState('')
  const box = useRef(null)
  const aiActive = AI_TOOLS.some(t => loc.pathname.startsWith(t.to))

  useEffect(() => { setMenu(false); setMobile(false) }, [loc.pathname])
  useEffect(() => {
    const h = e => { if (box.current && !box.current.contains(e.target)) setMenu(false) }
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h)
  }, [])
  const search = e => { e.preventDefault(); nav(q.trim() ? `/transactions?q=${encodeURIComponent(q.trim())}` : '/transactions'); setQ('') }

  return (
    <header className="relative z-30">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-slate-300/70"><span className="h-3 w-3 rounded-full border-2 border-slate-200/80" /></span>
          <span className="text-sm font-extrabold uppercase tracking-[.2em] text-slate-100">SpendSmart <span className="text-mint">AI</span></span>
        </Link>
        <button className="ml-auto text-slate-300 lg:hidden" onClick={() => setMobile(v => !v)} aria-label={mobile ? 'Close menu' : 'Open menu'}>{mobile ? <X size={24} /> : <Menu size={24} />}</button>

        <nav className="ml-auto hidden flex-wrap items-center gap-1 lg:flex" aria-label="Main">
          {main.map(l => <NavLink key={l.to} to={l.to} end className={({ isActive }) => `pill-link ${isActive ? 'active' : ''}`}>{l.label}</NavLink>)}
          <div ref={box} className="relative">
            <button onClick={() => setMenu(v => !v)} aria-expanded={menu} className={`pill-link inline-flex items-center gap-1 ${aiActive || menu ? 'active' : ''}`}>AI Tools <ChevronDown size={13} className={`transition ${menu ? 'rotate-180' : ''}`} /></button>
            {menu && (
              <div className="glass-frame absolute right-0 top-full z-40 mt-3 grid w-[560px] animate-pop grid-cols-2 gap-1.5 rounded-3xl !bg-ink-900/95 p-3">
                {AI_TOOLS.map(({ to, label, desc, icon: I }) => (
                  <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-2xl p-3 transition hover:bg-white/10 ${isActive ? 'bg-mint/10 ring-1 ring-mint/40' : ''}`}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-mint/25 to-iris/25 text-mint"><I size={17} /></span>
                    <span className="min-w-0"><span className="block text-[13px] font-semibold text-white">{label}</span><span className="block truncate text-xs text-slate-400">{desc}</span></span>
                  </NavLink>))}
              </div>)}
          </div>
        </nav>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <form onSubmit={search} className="glass-pill w-56 !py-1.5"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search transactions…" aria-label="Search transactions" className="w-full bg-transparent text-xs outline-none placeholder:text-slate-500" /><button aria-label="Search"><Search size={14} /></button></form>
        <span className="glass-pill !py-1.5 font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_#2dd4bf]" />Private · on-device</span>
        <button onClick={() => setConfirm(true)} className="glass-pill !py-1.5 transition hover:text-rose" title="Reset all data"><RotateCcw size={13} />Reset data</button>
      </div>

      {mobile && (
        <div className="glass-frame mt-4 animate-pop space-y-1 rounded-3xl !bg-ink-900/95 p-3 lg:hidden">
          {main.map(l => <NavLink key={l.to} to={l.to} end className={({ isActive }) => `block rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-mint/10 text-white' : 'text-slate-300'}`}>{l.label}</NavLink>)}
          <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">AI tools</p>
          {AI_TOOLS.map(({ to, label, icon: I }) => <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive ? 'bg-mint/10 text-white' : 'text-slate-300'}`}><I size={16} className="text-mint" />{label}</NavLink>)}
        </div>)}

      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" onClick={() => setConfirm(false)}>
          <div className="card max-w-sm animate-pop space-y-4 !bg-ink-900" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white">Reset everything to ₹0?</h2>
            <p className="text-sm text-slate-400">This permanently clears transactions, budgets, bills, goals and challenges stored in this browser.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
              <button type="button" className="btn bg-rose text-ink-950" onClick={() => { resetAll(); setConfirm(false) }}>Reset data</button>
            </div>
          </div>
        </div>)}
    </header>
  )
}
