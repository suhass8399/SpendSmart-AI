import { useState } from 'react'
import { Plus, Trash2, Laptop, Bike, Smartphone, Target, PiggyBank } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill } from '../components/ui'
import { goalPlan, baseline, monthName } from '../lib/finance'
import { fmt } from '../lib/format'

const KINDS = { laptop: ['Laptop', Laptop], bike: ['Bike', Bike], phone: ['Phone', Smartphone], other: ['Other', Target] }
const STATUS = { 'on-track': ['good', 'On track'], behind: ['high', 'Behind schedule'], overdue: ['high', 'Past deadline'], open: ['neutral', 'No deadline'] }

export default function Goals() {
  const { tx, goals, addGoal, removeGoal, updateGoal, contributeGoal } = useStore()
  const base = baseline(tx), surplus = base.income - base.expense
  const [f, setF] = useState({ name: '', kind: 'laptop', target: '', deadline: '', saved: '' })
  const [add, setAdd] = useState({})
  const submit = e => {
    e.preventDefault()
    addGoal({ name: f.name.trim(), kind: f.kind, target: Math.abs(+f.target), saved: Math.abs(+f.saved) || 0, deadline: f.deadline })
    setF({ name: '', kind: f.kind, target: '', deadline: '', saved: '' })
  }
  const plans = goals.map(g => [g, goalPlan(g, surplus)])
  const needed = plans.reduce((s, [g, p]) => s + (!p.done && g.deadline ? p.needed || 0 : 0), 0)
  return (
    <div className="space-y-6">
      <PageHeader title="Savings Goals" sub="Name what you’re saving for. I work out the monthly amount and when you’ll get there." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Active goals" value={plans.filter(([, p]) => !p.done).length} />
        <Stat label="Needed per month" value={fmt(needed)} sub="for goals with deadlines" />
        <Stat label="Your monthly surplus" value={fmt(surplus)} tone={surplus >= 0 ? 'text-mint' : 'text-rose'} sub={needed > surplus ? 'not enough for every goal' : 'covers your goals'} />
      </div>
      <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-6">
        <input required className="field sm:col-span-2" placeholder="Goal name (e.g. MacBook)" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Goal name" />
        <select className="field" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })} aria-label="Goal type">{Object.entries(KINDS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
        <input required type="number" min="1" className="field" placeholder="Target ₹" value={f.target} onChange={e => setF({ ...f, target: e.target.value })} aria-label="Target amount" />
        <input type="number" min="0" className="field" placeholder="Saved so far ₹" value={f.saved} onChange={e => setF({ ...f, saved: e.target.value })} aria-label="Already saved" />
        <input type="date" className="field" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} aria-label="Deadline (optional)" />
        <button className="btn-primary sm:col-span-6"><Plus size={16} />Add goal</button>
      </form>
      {goals.length === 0 && <p className="card text-center text-slate-400">No goals yet. Add one above — a deadline is optional; without one I’ll suggest a comfortable monthly amount.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map(([g, p]) => {
          const Icon = (KINDS[g.kind] || KINDS.other)[1]
          return (
            <div key={g.id} className="card space-y-3">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint/15 text-mint"><Icon size={18} /></div>
                <div className="min-w-0 flex-1"><p className="font-bold text-white">{g.name}</p><p className="text-sm text-slate-400">{fmt(g.saved || 0)} of {fmt(g.target)}{g.deadline && ` · by ${g.deadline}`}</p></div>
                {p.done ? <Pill tone="good">Funded 🎉</Pill> : <Pill tone={STATUS[p.status][0]}>{STATUS[p.status][1]}</Pill>}
                <button onClick={() => removeGoal(g.id)} aria-label={`Delete ${g.name}`} className="text-slate-500 hover:text-rose"><Trash2 size={16} /></button>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-gradient-to-r from-iris to-mint" style={{ width: `${p.pct * 100}%` }} /></div>
              {!p.done && (
                <div className="rounded-xl bg-ink-800 p-3 text-sm text-slate-300">
                  Save <b className="text-white">{fmt(p.planned)}/month</b> {p.userPlanned ? '(your plan)' : g.deadline ? '(calculated for your deadline)' : '(suggested: 30% of your surplus)'} → done in {p.months} month{p.months > 1 ? 's' : ''}, around <b className="text-mint">{monthName(p.eta.slice(0, 7), { month: 'long', year: 'numeric' })}</b>.
                  {p.shareOfSurplus !== null && <span className="text-slate-400"> That's {Math.round(p.shareOfSurplus * 100)}% of your surplus.</span>}
                  {p.status === 'behind' && <span className="text-rose"> At this pace you miss the deadline — you need {fmt(p.needed)}/month.</span>}
                </div>)}
              {!p.done && (
                <div className="flex flex-wrap gap-2">
                  <input type="number" min="1" className="field !w-32" placeholder="₹ amount" aria-label={`Add money to ${g.name}`} value={add[g.id] || ''} onChange={e => setAdd({ ...add, [g.id]: e.target.value })} />
                  <button className="btn-ghost" onClick={() => { if (+add[g.id] > 0) { contributeGoal(g.id, +add[g.id]); setAdd({ ...add, [g.id]: '' }) } }}><PiggyBank size={16} />Add savings</button>
                  <input type="number" min="0" className="field !w-36" placeholder="Plan ₹/month" aria-label={`Monthly plan for ${g.name}`} defaultValue={g.monthly || ''} onBlur={e => updateGoal(g.id, { monthly: Math.max(0, +e.target.value || 0) })} />
                </div>)}
            </div>)
        })}
      </div>
    </div>
  )
}
