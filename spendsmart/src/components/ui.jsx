import { Link } from 'react-router-dom'
import { Sparkles, Plus } from 'lucide-react'
import { useStore } from '../context/Store'

export function PageHeader({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{title}</h1>
        {sub && <p className="max-w-2xl text-slate-400">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Stat({ label, value, tone = 'text-white', sub }) {
  return (
    <div className="card !p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`num mt-1 text-2xl font-bold ${tone}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  )
}

const TONES = {
  high: 'bg-rose/15 text-rose ring-rose/30', medium: 'bg-amber/15 text-amber ring-amber/30',
  low: 'bg-sky/15 text-sky ring-sky/30', good: 'bg-mint/15 text-mint ring-mint/30', neutral: 'bg-ink-700 text-slate-300 ring-line'
}
export const Pill = ({ tone = 'neutral', children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${TONES[tone]}`}>{children}</span>
)

/** Shown on AI pages when there is nothing to analyse yet. */
export function NeedData({ what = 'this feature', needMonths = false }) {
  const { loadDemo } = useStore()
  return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-iris/15 text-iris"><Sparkles size={22} /></div>
      <h2 className="text-lg font-bold text-white">No data to analyse yet</h2>
      <p className="max-w-md text-sm text-slate-400">
        {what} learns from your transactions{needMonths ? ' — ideally a couple of months of them' : ''}. Add your own, or load realistic sample data to explore.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link to="/transactions" className="btn-ghost"><Plus size={16} />Add transactions</Link>
        <button className="btn-primary" onClick={loadDemo}><Sparkles size={16} />Load sample data</button>
      </div>
    </div>
  )
}
export const tip = { contentStyle: { background: '#0d1426', border: '1px solid #243051', borderRadius: 12, fontSize: 12 }, cursor: { fill: 'rgba(139,92,246,.08)' } }
export const axis = { stroke: '#64748b', fontSize: 12, tickLine: false, axisLine: false }
