import { RefreshCcw, Check, X } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill, NeedData } from '../components/ui'
import { detectSubscriptions } from '../lib/finance'
import { fmt, dateLabel } from '../lib/format'

export default function Subscriptions() {
  const { tx, subDecisions: dec, setSubDecision } = useStore()
  if (!tx.length) return <div className="space-y-6"><PageHeader title="Subscription Leaks" sub="Recurring payments you may have forgotten." /><NeedData what="The subscription detector" needMonths /></div>
  const d = detectSubscriptions(tx)
  const cancelSave = d.subs.filter(s => s.active && dec[s.key] === 'cancel').reduce((a, s) => a + s.monthly, 0)
  return (
    <div className="space-y-6">
      <PageHeader title="Subscription Leaks" sub="Found by looking for charges that repeat at a steady interval and for well-known service names." />
      {d.subs.length === 0 ? <div className="card text-slate-300">No recurring payments detected yet. They show up once the same charge appears in two different months.</div> : <>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Spent this month" value={fmt(d.thisMonth)} tone="text-white" />
          <Stat label="Monthly run-rate" value={fmt(d.monthly)} />
          <Stat label="Per year" value={fmt(d.yearly)} tone="text-amber" />
          <Stat label="You plan to cancel" value={fmt(cancelSave)} tone="text-mint" sub="per month" />
        </div>
        <ul className="space-y-3">
          {d.subs.map(s => (
            <li key={s.key} className={`card !p-4 ${dec[s.key] === 'cancel' ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-iris/15 text-iris"><RefreshCcw size={18} /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{s.name} {!s.active && <Pill tone="low">inactive</Pill>} {dec[s.key] === 'keep' && <Pill tone="good">keeping</Pill>} {dec[s.key] === 'cancel' && <Pill tone="high">to cancel</Pill>}</p>
                  <p className="text-sm text-slate-400">{fmt(s.amount)} {s.period} · charged {s.count}× ({fmt(s.total)} total) · {s.active ? `next ≈ ${dateLabel(s.next)}` : `last ${dateLabel(s.last)}`}</p>
                  {s.reasons.length > 0 && <ul className="mt-1.5 space-y-0.5 text-xs text-amber">{s.reasons.map(r => <li key={r}>⚠ {r}</li>)}</ul>}
                </div>
                <div className="text-right"><p className="num font-bold text-white">{fmt(s.monthly)}<span className="text-xs text-slate-500">/mo</span></p>
                  <div className="mt-2 flex gap-1.5">
                    <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => setSubDecision(s.key, dec[s.key] === 'keep' ? null : 'keep')}><Check size={14} />Keep</button>
                    <button className="btn-ghost !px-2.5 !py-1.5 text-xs !text-rose" onClick={() => setSubDecision(s.key, dec[s.key] === 'cancel' ? null : 'cancel')}><X size={14} />Cancel</button></div></div>
              </div>
            </li>))}
        </ul></>}
    </div>
  )
}
