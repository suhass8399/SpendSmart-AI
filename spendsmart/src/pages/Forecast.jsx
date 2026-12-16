import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Area } from 'recharts'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill, NeedData, tip, axis } from '../components/ui'
import { forecast, monthName } from '../lib/finance'
import { fmt, short } from '../lib/format'

export default function Forecast() {
  const { tx, bills } = useStore()
  if (!tx.length) return <div className="space-y-6"><PageHeader title="Expense Forecast" sub="Predicts next month's spending from your history." /><NeedData what="The predictor" needMonths /></div>
  const f = forecast(tx, bills)
  const tone = { High: 'good', Medium: 'medium', Low: 'low' }[f.confidence]
  return (
    <div className="space-y-6">
      <PageHeader title="Expense Forecast" sub="A trend + weighted-average model learns each category's pattern from past months and projects the next one." />
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-br from-iris/15 to-transparent">
        <div>
          <p className="text-sm text-slate-400">Expected expenses in {monthName(f.nextKey, { month: 'long', year: 'numeric' })}</p>
          <p className="num text-4xl font-bold text-white" data-testid="forecast-total">{fmt(f.total)}</p>
          <p className="mt-1 text-sm text-slate-400">Likely range {fmt(f.low)} – {fmt(f.high)}</p>
        </div>
        <div className="space-y-2 text-right">
          <Pill tone={tone}>{f.confidence} confidence · {f.n} month{f.n === 1 ? '' : 's'} of history</Pill>
          {f.vsLast !== null && <p className={`flex items-center justify-end gap-1 text-sm ${f.vsLast > 0 ? 'text-rose' : 'text-mint'}`}>{f.vsLast > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}{Math.abs(Math.round(f.vsLast * 100))}% {f.vsLast > 0 ? 'higher' : 'lower'} than last month ({fmt(f.lastExpense)})</p>}
        </div>
      </div>
      {f.n < 2 && <p className="rounded-xl border border-amber/30 bg-amber/10 p-3 text-sm text-amber">Only {f.n ? 'one month' : 'the current month'} of history so far — this estimate is rough. It sharpens with every month you log.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="This month so far" value={fmt(f.thisMonthSoFar)} />
        <Stat label="This month likely finish" value={fmt(f.thisMonth)} sub="pace + usual fixed costs" />
        <Stat label="Scheduled bills added" value={fmt(f.billsAdded)} sub="bills not yet seen in history" />
      </div>
      <div className="card">
        <h2 className="mb-4 text-lg font-bold text-white">History and prediction</h2>
        <div className="h-72">
          <ResponsiveContainer>
            <ComposedChart data={f.series}>
              <CartesianGrid stroke="#1b2644" vertical={false} />
              <XAxis dataKey="label" {...axis} /><YAxis {...axis} tickFormatter={short} width={48} />
              <Tooltip {...tip} formatter={v => fmt(v)} />
              <Bar dataKey="actual" name="Actual" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              <Area dataKey="high" name="Upper" stroke="none" fill="#34d399" fillOpacity={0.12} />
              <Line dataKey="predicted" name="Predicted" stroke="#34d399" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4, fill: '#34d399' }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card !p-0 overflow-hidden">
        <h2 className="border-b border-line p-4 text-lg font-bold text-white">By category</h2>
        <ul className="divide-y divide-line">
          {f.byCat.map(r => (
            <li key={r.cat} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-200">{r.cat}</span>
              <span className="flex items-center gap-4"><span className="text-xs text-slate-500">last month {fmt(r.last)}</span>
                {r.change !== null && <span className={`w-12 text-right text-xs ${r.change > 0.05 ? 'text-rose' : r.change < -0.05 ? 'text-mint' : 'text-slate-500'}`}>{r.change > 0 ? '+' : ''}{Math.round(r.change * 100)}%</span>}
                <span className="w-20 text-right font-semibold text-white">{fmt(r.predicted)}</span></span>
            </li>))}
        </ul>
      </div>
    </div>
  )
}
