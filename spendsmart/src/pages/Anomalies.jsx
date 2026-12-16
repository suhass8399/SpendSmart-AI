import { AlertTriangle, ThumbsUp, ShieldCheck } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'
import { useStore } from '../context/Store'
import { PageHeader, Pill, NeedData, tip, axis } from '../components/ui'
import { anomalies } from '../lib/finance'
import { short, fmt } from '../lib/format'

export default function Anomalies() {
  const { tx } = useStore()
  if (!tx.length) return <div className="space-y-6"><PageHeader title="Unusual Spending" sub="Alerts when spending drifts from your normal." /><NeedData what="The detector" needMonths /></div>
  const a = anomalies(tx)
  return (
    <div className="space-y-6">
      <PageHeader title="Unusual Spending" sub="Compares this month with the same days last month, and checks single purchases and repeat charges against your history." />
      {a.needsHistory && <p className="rounded-xl border border-amber/30 bg-amber/10 p-3 text-sm text-amber">There’s no data for last month yet, so month-over-month alerts are off. Large-purchase and duplicate checks still run.</p>}
      {a.items.length === 0 ? (
        <div className="card flex items-center gap-3 text-mint"><ShieldCheck /> <p className="text-slate-200">All clear — nothing unusual in your recent spending.</p></div>
      ) : (
        <ul className="space-y-3">
          {a.items.map(i => (
            <li key={i.id} className="card flex gap-3 !p-4">
              <AlertTriangle className={i.severity === 'high' ? 'text-rose' : i.severity === 'medium' ? 'text-amber' : 'text-sky'} />
              <div className="min-w-0 flex-1"><p className="font-semibold text-white">{i.title}</p><p className="text-sm text-slate-400">{i.detail}</p></div>
              <Pill tone={i.severity}>{i.severity}</Pill>
            </li>))}
        </ul>
      )}
      {a.good.length > 0 && <div className="space-y-2">{a.good.map(g => <div key={g.id} className="card flex items-center gap-3 !p-4"><ThumbsUp className="text-mint" size={18} /><p className="text-sm"><span className="font-semibold text-white">{g.title}</span> <span className="text-slate-400">· {g.detail}</span></p></div>)}</div>}
      {a.compare.length > 0 && (
        <div className="card">
          <h2 className="mb-1 text-lg font-bold text-white">This month vs last month (same days)</h2>
          <div className="h-72"><ResponsiveContainer><BarChart data={a.compare}><CartesianGrid stroke="#1b2644" vertical={false} /><XAxis dataKey="cat" {...axis} /><YAxis {...axis} tickFormatter={short} width={48} /><Tooltip {...tip} formatter={v => fmt(v)} /><Legend />
            <Bar dataKey="previous" name="Last month" fill="#475569" radius={[6, 6, 0, 0]} /><Bar dataKey="current" name="This month" fill="#8b5cf6" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>)}
    </div>
  )
}
