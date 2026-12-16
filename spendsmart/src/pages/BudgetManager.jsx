import { useState } from 'react'
import { PiggyBank, Check, RotateCcw, Plus, Trash2, CalendarClock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/Store'
import InlineAssistant from '../components/InlineAssistant'
import { CATS, EXPENSE_CATS } from '../data/seed'
import { fmt } from '../lib/format'

export default function BudgetManager() {
  const { budget, setBudget, catBudgets, setCatBudget, bills, addBill, removeBill, stats: s } = useStore()
  const [val, setVal] = useState(budget > 0 ? String(budget) : '')
  const [savedMsg, setSavedMsg] = useState(false)

  // Category budget inputs
  const [selectedCat, setSelectedCat] = useState(EXPENSE_CATS[0] || 'Food')
  const [catLimit, setCatLimit] = useState('')

  // Recurring bill inputs
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billDay, setBillDay] = useState('1')
  const [billCat, setBillCat] = useState('Bills')

  const handleSave = e => {
    e.preventDefault()
    setBudget(val)
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 2000)
  }

  const handleClearBudget = () => {
    setBudget(0)
    setVal('')
  }

  const handleAddCatBudget = e => {
    e.preventDefault()
    const num = Math.max(0, Number(catLimit) || 0)
    if (num <= 0) return
    setCatBudget(selectedCat, num)
    setCatLimit('')
  }

  const handleAddBill = e => {
    e.preventDefault()
    const amt = Math.max(0, Number(billAmount) || 0)
    const day = Math.min(31, Math.max(1, Number(billDay) || 1))
    if (!billName.trim() || amt <= 0) return
    addBill({ name: billName.trim(), amount: amt, day, cat: billCat })
    setBillName('')
    setBillAmount('')
    setBillDay('1')
  }

  const pctUsed = budget > 0 ? Math.min(100, Math.round((s.expense / budget) * 100)) : 0
  const cats = Object.entries(s.byCat)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">Budget Manager</h1>
          <p className="text-slate-400">Set your monthly budget, category limits, and recurring bills from scratch.</p>
        </div>
        <Link to="/transactions" className="btn-primary">
          <Plus size={18} />
          Add transaction
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleSave} className="card space-y-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-iris/15 text-iris">
              <PiggyBank size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Overall Monthly Budget</h2>
              <p className="text-xs text-slate-400">Starts at ₹0 until you enter your own target.</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Monthly budget amount (₹)</label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 50000"
              value={val}
              onChange={e => setVal(e.target.value)}
              className="field"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary">
              <Check size={16} />
              Save budget
            </button>
            {budget > 0 && (
              <button type="button" onClick={handleClearBudget} className="btn-ghost">
                <RotateCcw size={16} />
                Reset budget to ₹0
              </button>
            )}
            {savedMsg && <span className="text-sm font-medium text-mint">Budget updated!</span>}
          </div>
        </form>

        <div className="card flex flex-col justify-between space-y-4">
          <div>
            <p className="text-sm text-slate-400">Current Month Budget Overview</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-line bg-ink-950/60 p-3">
                <p className="text-xs text-slate-400">Budget</p>
                <p className="num mt-1 text-xl font-bold text-white">{fmt(budget)}</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-950/60 p-3">
                <p className="text-xs text-slate-400">Spent</p>
                <p className="num mt-1 text-xl font-bold text-rose">{fmt(s.expense)}</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-950/60 p-3">
                <p className="text-xs text-slate-400">Budget left</p>
                <p className="num mt-1 text-xl font-bold text-mint">{fmt(s.remaining)}</p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs text-slate-400">
              <span>Budget utilization</span>
              <span>{budget > 0 ? `${pctUsed}% used` : 'No budget set'}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-ink-800">
              <div
                className={`h-full rounded-full transition-all ${pctUsed > 85 ? 'bg-rose' : 'bg-mint'}`}
                style={{ width: `${budget > 0 ? pctUsed : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Category Budgets */}
        <div className="card space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Category Budgets</h2>
            <p className="text-xs text-slate-400">Optional limits per spending category.</p>
          </div>

          <form onSubmit={handleAddCatBudget} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select className="field" value={selectedCat} onChange={e => setSelectedCat(e.target.value)}>
              {EXPENSE_CATS.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              placeholder="Limit (₹)"
              value={catLimit}
              onChange={e => setCatLimit(e.target.value)}
              className="field"
            />
            <button type="submit" className="btn-primary">
              Set limit
            </button>
          </form>

          {Object.keys(catBudgets).length > 0 ? (
            <ul className="divide-y divide-line">
              {Object.entries(catBudgets).map(([cat, limit]) => {
                const spent = s.byCat[cat] || 0
                const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
                return (
                  <li key={cat} className="space-y-1.5 py-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-slate-100">
                        <i className="h-2.5 w-2.5 rounded-full" style={{ background: CATS[cat]?.color || '#8b5cf6' }} />
                        {cat}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-300">
                          {fmt(spent)} / {fmt(limit)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCatBudget(cat, 0)}
                          className="text-slate-500 hover:text-rose"
                          aria-label={`Remove ${cat} limit`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-800">
                      <div
                        className={`h-full rounded-full ${pct > 90 ? 'bg-rose' : 'bg-iris'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line/80 bg-ink-950/40 py-6 text-center text-xs text-slate-400">
              No category budgets set yet.
            </p>
          )}
        </div>

        {/* Recurring Bills */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock size={18} className="text-amber" />
            <div>
              <h2 className="text-lg font-bold text-white">Upcoming Recurring Bills</h2>
              <p className="text-xs text-slate-400">Bills due later this month are deducted from Safe-to-Spend.</p>
            </div>
          </div>

          <form onSubmit={handleAddBill} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Bill name"
              value={billName}
              onChange={e => setBillName(e.target.value)}
              className="field sm:col-span-2"
            />
            <input
              type="number"
              min="1"
              placeholder="Amount (₹)"
              value={billAmount}
              onChange={e => setBillAmount(e.target.value)}
              className="field"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Day"
                title="Due day of month (1-31)"
                value={billDay}
                onChange={e => setBillDay(e.target.value)}
                className="field"
              />
              <button type="submit" className="btn-primary !px-3" aria-label="Add bill">
                <Plus size={16} />
              </button>
            </div>
          </form>

          {bills.length > 0 ? (
            <ul className="divide-y divide-line">
              {bills.map(b => (
                <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="text-slate-100">{b.name}</p>
                    <p className="text-xs text-slate-500">Due on day {b.day} of month</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{fmt(b.amount)}</span>
                    <button
                      type="button"
                      onClick={() => removeBill(b.id)}
                      className="text-slate-500 hover:text-rose"
                      aria-label="Delete bill"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line/80 bg-ink-950/40 py-6 text-center text-xs text-slate-400">
              No recurring bills added yet.
            </p>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg font-bold text-white">Actual spending by category this month</h2>
        {cats.length > 0 ? (
          <ul className="divide-y divide-line">
            {cats.map(c => (
              <li key={c.name} className="flex items-center justify-between py-3 text-sm">
                <span className="flex items-center gap-2.5">
                  <i className="h-2.5 w-2.5 rounded-full" style={{ background: CATS[c.name]?.color || '#8b5cf6' }} />
                  <span className="text-slate-100">{c.name}</span>
                </span>
                <span className="font-semibold text-white">{fmt(c.value)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">
            No expenses recorded this month. Add transactions to see category totals.
          </p>
        )}
      </div>
      <InlineAssistant
        title="Ask AI About Your Budget"
        subtitle="Ask how much budget is left, check category limits, or review upcoming bills."
        prompts={['How much budget is left?', 'What bills are due?', 'How much is safe to spend?']}
      />
    </div>
  )
}
