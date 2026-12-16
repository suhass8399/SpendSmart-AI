import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts'
import { Wallet, ArrowDownLeft, ArrowUpRight, PiggyBank, Sparkles, CalendarClock, Plus, Pencil, Check, RotateCcw } from 'lucide-react'
import { useStore } from '../context/Store'
import InlineAssistant from '../components/InlineAssistant'
import { CATS } from '../data/seed'
import { fmt, short, dateLabel } from '../lib/format'

const tip = { contentStyle: { background: '#0d1426', border: '1px solid #243051', borderRadius: 12, fontSize: 12 }, formatter: v => fmt(v), cursor: { fill: 'rgba(139,92,246,.08)' } }
const axis = { stroke: '#64748b', fontSize: 12, tickLine: false, axisLine: false }

function Stat({ icon: I, label, value, tone, action }) {
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <div className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><I size={18} /></div>
        {action}
      </div>
      <p className="text-sm text-slate-400">{label}</p>
      <p className="num text-2xl font-bold text-white">{value}</p>
    </div>
  )
}

function Gauge({ safe, budget, income, perDay, daysLeft, hasRecords }) {
  const R = 78, C = 2 * Math.PI * R
  const base = budget > 0 ? budget : income
  const pct = !hasRecords || base <= 0 ? 0 : Math.min(1, Math.max(0, safe / base))

  return (
    <div className="card flex flex-col items-center gap-5 sm:flex-row sm:gap-8 lg:col-span-2">
      <svg width="190" height="190" viewBox="0 0 200 200" className="shrink-0 -rotate-90" role="img" aria-label={`Safe to spend ${fmt(safe)}`}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="#1b2644" strokeWidth="14" />
        {pct > 0 && (
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke="url(#g)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct)}
            className="ring"
            style={{ '--len': C }}
          />
        )}
        <defs>
          <linearGradient id="g">
            <stop offset="0" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#34d399" />
          </linearGradient>
        </defs>
      </svg>
      <div>
        <p className="text-sm text-slate-400">Safe to spend this month</p>
        <p className="num text-5xl font-bold text-white">{fmt(safe)}</p>
        {hasRecords ? (
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            Based on your recorded {budget > 0 ? 'budget' : 'income'} and expenses, you can spend about{' '}
            <span className="font-semibold text-mint">{fmt(perDay)}</span> a day for the next {daysLeft} days.
          </p>
        ) : (
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            No transactions recorded yet. Add your income, expenses, or a monthly budget to calculate your safe-to-spend allowance.
          </p>
        )}
      </div>
    </div>
  )
}

function EmptyState({ title, subtitle }) {
  return (
    <div className="flex h-full min-h-[150px] flex-col items-center justify-center rounded-xl border border-dashed border-line/80 bg-ink-950/40 px-4 py-6 text-center">
      <p className="text-sm font-medium text-slate-300">{title}</p>
      {subtitle && <p className="mt-1 max-w-xs text-xs text-slate-500">{subtitle}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { stats: s, tx, budget, setBudget, resetAll } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetInput, setBudgetInput] = useState('')

  const cats = Object.entries(s.byCat).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const top = cats[0]
  const delta = top && s.prevCat[top.name] ? Math.round((top.value / s.prevCat[top.name] - 1) * 100) : null
  const used = s.budget > 0 ? Math.round((s.expense / s.budget) * 100) : 0
  const rate = s.income > 0 ? Math.round(((s.income - s.expense) / s.income) * 100) : 0

  const hasMonthlyData = s.months.some(m => m.income > 0 || m.expense > 0)
  const hasDailyData = s.hasRecords && (s.expense > 0 || s.budget > 0)

  const insights = s.hasRecords
    ? [
        top && {
          t: `${top.name} is your biggest category`,
          d: `${fmt(top.value)} so far${delta !== null ? `, ${delta >= 0 ? 'up' : 'down'} ${Math.abs(delta)}% on last month` : ''}.`,
          c: 'text-iris'
        },
        s.budget > 0 && {
          t: `${used}% of budget used`,
          d: used > 80 ? 'You are close to the limit. Pause non-essential spending.' : 'You are on track for this month.',
          c: used > 80 ? 'text-rose' : 'text-mint'
        },
        s.income > 0 && {
          t: `Savings rate: ${rate}%`,
          d: rate >= 20 ? 'Above the 20% benchmark. Consider moving the surplus to a goal.' : 'Below 20%. Trimming one category could close the gap.',
          c: 'text-sky'
        }
      ].filter(Boolean)
    : []

  const startEditBudget = () => {
    setBudgetInput(budget > 0 ? String(budget) : '')
    setEditingBudget(true)
  }

  const saveBudget = e => {
    e.preventDefault()
    setBudget(budgetInput)
    setEditingBudget(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">Your month at a glance</h1>
          <p className="text-slate-400">{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-ghost border-rose/30 text-rose hover:bg-rose/10"
          >
            <RotateCcw size={16} />
            Reset to ₹0
          </button>
          <Link to="/transactions" className="btn-primary">
            <Plus size={18} />
            Add transaction
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <Gauge
          safe={s.safe}
          budget={s.budget}
          income={s.income}
          perDay={s.perDay}
          daysLeft={s.daysLeft}
          hasRecords={s.hasRecords}
        />
        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          <Stat icon={Wallet} label="Total balance" value={fmt(s.balance)} tone="bg-sky/15 text-sky" />
          <Stat icon={ArrowDownLeft} label="Income" value={fmt(s.income)} tone="bg-mint/15 text-mint" />
          <Stat icon={ArrowUpRight} label="Expenditure" value={fmt(s.expense)} tone="bg-rose/15 text-rose" />
          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-iris/15 text-iris">
                <PiggyBank size={18} />
              </div>
              {!editingBudget && (
                <button
                  type="button"
                  onClick={startEditBudget}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-ink-800 hover:text-white"
                  title="Set monthly budget"
                >
                  <Pencil size={12} />
                  {budget > 0 ? 'Edit' : 'Set'}
                </button>
              )}
            </div>
            <p className="text-sm text-slate-400">Budget left</p>
            {editingBudget ? (
              <form onSubmit={saveBudget} className="mt-1 flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  placeholder="Monthly budget"
                  value={budgetInput}
                  onChange={e => setBudgetInput(e.target.value)}
                  className="field !py-1.5 !px-2.5 text-sm"
                  autoFocus
                />
                <button type="submit" className="btn-primary !px-2.5 !py-1.5" aria-label="Save budget">
                  <Check size={16} />
                </button>
              </form>
            ) : (
              <p className="num text-2xl font-bold text-white">{fmt(s.remaining)}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-4 text-lg font-bold text-white">Income vs expenditure</h2>
          <div className="h-64">
            {hasMonthlyData ? (
              <ResponsiveContainer>
                <BarChart data={s.months} barGap={4}>
                  <CartesianGrid vertical={false} stroke="#1b2644" />
                  <XAxis dataKey="month" {...axis} />
                  <YAxis {...axis} tickFormatter={short} width={48} />
                  <Tooltip {...tip} />
                  <Bar dataKey="income" fill="#34d399" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No income or expenditure data yet"
                subtitle="Your 6-month income and spending comparison will appear here once you add transactions."
              />
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-2 text-lg font-bold text-white">By category</h2>
          {cats.length > 0 ? (
            <>
              <div className="h-40">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={cats} dataKey="value" innerRadius={44} outerRadius={70} paddingAngle={3} stroke="none">
                      {cats.map(c => (
                        <Cell key={c.name} fill={CATS[c.name]?.color || '#8b5cf6'} />
                      ))}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {cats.slice(0, 5).map(c => (
                  <li key={c.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <i className="h-2.5 w-2.5 rounded-full" style={{ background: CATS[c.name]?.color || '#8b5cf6' }} />
                      {c.name}
                    </span>
                    <span className="text-slate-400">{fmt(c.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="h-64">
              <EmptyState
                title="No category breakdown"
                subtitle="Add expenses to see how your spending is distributed across categories."
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-1 text-lg font-bold text-white">Spending trend this month</h2>
          <p className="mb-3 text-sm text-slate-400">Cumulative spend against an even budget pace.</p>
          <div className="h-56">
            {hasDailyData ? (
              <ResponsiveContainer>
                <LineChart data={s.daily}>
                  <CartesianGrid vertical={false} stroke="#1b2644" />
                  <XAxis dataKey="day" {...axis} />
                  <YAxis {...axis} tickFormatter={short} width={48} />
                  <Tooltip {...tip} />
                  {s.budget > 0 && <Line dataKey="pace" stroke="#60a5fa" strokeDasharray="5 5" dot={false} name="Budget pace" />}
                  <Line dataKey="spent" stroke="#34d399" strokeWidth={3} dot={false} name="Spent" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No spending trend data yet"
                subtitle="Cumulative daily spending will plot here as you log expenses this month."
              />
            )}
          </div>
        </div>

        <div className="card border-iris/30 bg-gradient-to-b from-iris/10 to-transparent">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
            <Sparkles size={18} className="text-iris" />
            AI insights
          </h2>
          {insights.length > 0 ? (
            <ul className="space-y-3">
              {insights.map(i => (
                <li key={i.t}>
                  <p className={`text-sm font-semibold ${i.c}`}>{i.t}</p>
                  <p className="text-sm text-slate-400">{i.d}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No insights yet"
              subtitle="Add transactions or set a budget to generate personalized spending insights."
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
            <CalendarClock size={18} className="text-amber" />
            Upcoming bills
          </h2>
          {s.upcoming.length > 0 ? (
            <ul className="divide-y divide-line">
              {s.upcoming.slice(0, 5).map(b => (
                <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="text-slate-100">{b.name}</p>
                    <p className="text-xs text-slate-500">Due on day {b.day}</p>
                  </div>
                  <span className="font-semibold">{fmt(b.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No upcoming bills"
              subtitle="Add recurring bills in Budget Manager to track due dates here."
            />
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent transactions</h2>
            <Link to="/transactions" className="text-sm text-sky hover:underline">
              View all
            </Link>
          </div>
          {tx.length > 0 ? (
            <ul className="divide-y divide-line">
              {tx.slice(0, 6).map(t => (
                <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <i className="h-2.5 w-2.5 rounded-full" style={{ background: CATS[t.cat]?.color || '#8b5cf6' }} />
                  <div className="flex-1">
                    <p className="text-slate-100">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.cat} · {dateLabel(t.date)}
                    </p>
                  </div>
                  <span className={`font-semibold ${t.type === 'income' ? 'text-mint' : 'text-slate-200'}`}>
                    {t.type === 'income' ? '+' : '-'}
                    {fmt(t.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No transactions yet"
              subtitle="Click 'Add transaction' to record your first income or expense."
            />
          )}
        </div>
      </div>

      <InlineAssistant
        title="AI Financial Assistant"
        subtitle="Ask questions about your live dashboard totals, budget, spending categories, or purchases."
      />

      {confirmReset && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" onClick={() => setConfirmReset(false)}>
          <div className="card max-w-sm animate-pop space-y-4 !bg-ink-900" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white">Reset all financial data to ₹0?</h2>
            <p className="text-sm text-slate-400">
              This clears all transactions, budgets, and cached browser data so every card and chart resets to ₹0.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn bg-rose text-ink-950 hover:bg-rose/90"
                onClick={() => {
                  resetAll()
                  setEditingBudget(false)
                  setConfirmReset(false)
                }}
              >
                Reset everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
