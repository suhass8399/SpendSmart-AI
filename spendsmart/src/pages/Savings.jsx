import { Lightbulb, Target } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill, NeedData } from '../components/ui'
import { recommendations } from '../lib/finance'
import { fmt } from '../lib/format'

const EFFORT = { Easy: 'good', Medium: 'medium', Hard: 'high' }

export default function Savings() {
  const { tx, catBudgets, goals, bills, subDecisions } = useStore()
  if (!tx.length) return <div className="space-y-6"><PageHeader title="Smart Savings" sub="Where you can realistically spend less." /><NeedData what="Smart Savings" needMonths /></div>
  const r = recommendations(tx, { catBudgets, goals, bills, decisions: subDecisions })
  return (
    <div className="space-y-6">
      <PageHeader title="Smart Savings" sub="Realistic cuts, sized to your own habits — not generic advice." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Potential savings" value={`${fmt(r.total)}/mo`} tone="text-mint" sub={`${fmt(r.total * 12)} a year`} />
        <Stat label="Current monthly surplus" value={fmt(r.surplus)} tone={r.surplus >= 0 ? 'text-white' : 'text-rose'} />
        <Stat label="Goals need" value={r.goalsNeeded ? `${fmt(r.goalsNeeded)}/mo` : '—'} sub={r.goalsNeeded ? (r.gap > 0 ? `${fmt(r.gap)} more than you have spare` : 'covered by your surplus') : 'add a goal with a deadline'} />
      </div>
      {r.gap > 0 && (
        <div className="card flex gap-3 border-iris/40 bg-iris/10">
          <Target className="shrink-0 text-iris" />
          <p className="text-sm text-slate-200">To hit your goals you need <b className="text-white">{fmt(r.gap)}/month</b> more. {r.closesGap ? <>The top {r.plan.length} suggestion{r.plan.length > 1 ? 's' : ''} below ({r.plan.map(p => p.title.split(' by ')[0].replace(/^(Reduce|Cut) /, '')).join(', ')}) would close that gap.</> : <>Even all suggestions below fall {fmt(r.gap - r.total)} short — consider extending a goal’s deadline.</>}</p>
        </div>)}
      {r.items.length === 0 ? <div className="card text-slate-300">Your spending looks lean — nothing sizeable to trim. Nice.</div> : (
        <ul className="space-y-3">
          {r.items.map(i => (
            <li key={i.id} className="card flex items-start gap-3 !p-4">
              <Lightbulb className="mt-0.5 shrink-0 text-amber" size={20} />
              <div className="min-w-0 flex-1"><p className="font-semibold text-white">{i.title}</p><p className="text-sm text-slate-400">{i.detail}</p></div>
              <div className="space-y-1 text-right"><p className="num font-bold text-mint">+{fmt(i.amount)}</p><Pill tone={EFFORT[i.effort]}>{i.effort}</Pill></div>
            </li>))}
        </ul>)}
    </div>
  )
}
