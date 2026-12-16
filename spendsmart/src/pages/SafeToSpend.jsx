import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Plus, PiggyBank, Calculator } from 'lucide-react'
import { useStore } from '../context/Store'
import InlineAssistant from '../components/InlineAssistant'
import { fmt } from '../lib/format'

export default function SafeToSpend() {
  const { stats: s, budget, tx } = useStore()
  const [plannedPurchase, setPlannedPurchase] = useState('')

  const R = 84
  const C = 2 * Math.PI * R
  const base = budget > 0 ? budget : s.income
  const pct = tx.length === 0 && budget === 0 ? 0 : base > 0 ? Math.min(1, Math.max(0, s.safe / base)) : 0

  const simCost = Math.max(0, Number(plannedPurchase) || 0)
  const afterPurchase = Math.max(0, s.safe - simCost)
  const newPerDay = s.daysLeft > 0 ? afterPurchase / s.daysLeft : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">Safe to Spend</h1>
          <p className="text-slate-400">Calculated strictly from your entered budget, income, expenses, and upcoming bills.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/budget" className="btn-ghost">
            <PiggyBank size={18} />
            Manage budget
          </Link>
          <Link to="/transactions" className="btn-primary">
            <Plus size={18} />
            Add transaction
          </Link>
        </div>
      </div>

      <div className="card flex flex-col items-center gap-8 p-8 sm:flex-row">
        <svg width="210" height="210" viewBox="0 0 210 210" className="shrink-0 -rotate-90">
          <circle cx="105" cy="105" r={R} fill="none" stroke="#1b2644" strokeWidth="16" />
          {pct > 0 && (
            <circle
              cx="105"
              cy="105"
              r={R}
              fill="none"
              stroke="url(#safeGrad)"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct)}
            />
          )}
          <defs>
            <linearGradient id="safeGrad">
              <stop offset="0" stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#34d399" />
            </linearGradient>
          </defs>
        </svg>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-mint/10 px-3 py-1 text-xs font-semibold text-mint">
            <ShieldCheck size={14} />
            Live allowance
          </div>
          <p className="num text-5xl font-bold text-white">{fmt(s.safe)}</p>
          <p className="max-w-md text-sm leading-relaxed text-slate-400">
            {tx.length === 0 && budget === 0
              ? 'Your Safe-to-Spend is ₹0 because no budget or transactions have been entered yet.'
              : `You can spend roughly ${fmt(s.perDay)} per day across the remaining ${s.daysLeft} days of this month.`}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card">
          <p className="text-sm text-slate-400">Monthly Budget</p>
          <p className="num mt-1 text-2xl font-bold text-white">{fmt(budget)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-400">This Month Income</p>
          <p className="num mt-1 text-2xl font-bold text-mint">{fmt(s.income)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-400">This Month Expenditure</p>
          <p className="num mt-1 text-2xl font-bold text-rose">{fmt(s.expense)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-400">Upcoming Bills Due</p>
          <p className="num mt-1 text-2xl font-bold text-amber">{fmt(s.billsTotal)}</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex items-center gap-2.5">
          <Calculator size={18} className="text-sky" />
          <div>
            <h2 className="text-lg font-bold text-white">Purchase Impact Check</h2>
            <p className="text-xs text-slate-400">Test how a planned purchase affects your remaining Safe-to-Spend.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Planned purchase amount (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 2500"
              value={plannedPurchase}
              onChange={e => setPlannedPurchase(e.target.value)}
              className="field"
            />
          </div>
          <div className="rounded-xl border border-line bg-ink-950/60 p-3">
            <p className="text-xs text-slate-400">Safe-to-Spend after purchase</p>
            <p className={`num mt-1 text-xl font-bold ${simCost > s.safe ? 'text-rose' : 'text-mint'}`}>
              {fmt(afterPurchase)}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-ink-950/60 p-3">
            <p className="text-xs text-slate-400">New daily allowance ({s.daysLeft} days left)</p>
            <p className="num mt-1 text-xl font-bold text-white">{fmt(newPerDay)} / day</p>
          </div>
        </div>
      </div>
      <InlineAssistant
        title="Ask AI About Safe-to-Spend"
        subtitle="Ask about your daily allowance or test whether you can afford a purchase."
        prompts={['How much is safe to spend?', 'Can I afford a ₹2,000 purchase?', 'How much budget is left?']}
      />
    </div>
  )
}
