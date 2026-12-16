import { useStore } from '../context/Store'
import { PageHeader, NeedData } from '../components/ui'
import { healthScore } from '../lib/finance'

const COLOR = t => (t >= 80 ? '#34d399' : t >= 65 ? '#60a5fa' : t >= 50 ? '#fbbf24' : '#fb7185')

export default function Health() {
  const { tx, budget, catBudgets, bills } = useStore()
  const h = healthScore(tx, { budget, catBudgets, bills })
  if (!h) return <div className="space-y-6"><PageHeader title="Financial Health Score" sub="One number for your money habits." /><NeedData what="The health score" /></div>
  const R = 84, C = 2 * Math.PI * R, col = COLOR(h.total)
  return (
    <div className="space-y-6">
      <PageHeader title="Financial Health Score" sub={`Based on saving habits, budget discipline, spending patterns and debt — ${h.months} month${h.months > 1 ? 's' : ''} of data.`} />
      <div className="card flex flex-col items-center gap-8 p-8 sm:flex-row">
        <div className="relative shrink-0">
          <svg width="210" height="210" viewBox="0 0 210 210" className="-rotate-90" role="img" aria-label={`Score ${h.total} out of 100`}>
            <circle cx="105" cy="105" r={R} fill="none" stroke="#1b2644" strokeWidth="16" />
            <circle cx="105" cy="105" r={R} fill="none" stroke={col} strokeWidth="16" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - h.total / 100)} className="ring" style={{ '--len': C }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center"><div><p className="num text-5xl font-bold text-white" data-testid="health-total">{h.total}</p><p className="text-sm text-slate-400">out of 100</p></div></div>
        </div>
        <div><p className="num text-3xl font-bold" style={{ color: col }}>{h.grade}</p>
          <p className="mt-2 max-w-md text-slate-300">Your biggest opportunity is <b className="text-white">{h.weakest.label.toLowerCase()}</b> ({h.weakest.score}/25): {h.weakest.note}</p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {h.parts.map(p => (
          <div key={p.id} className="card space-y-2">
            <div className="flex items-baseline justify-between"><h2 className="font-bold text-white">{p.label}</h2><span className="num text-lg font-bold text-white">{p.score}<span className="text-sm text-slate-500">/25</span></span></div>
            <div className="h-2 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full" style={{ width: `${p.score * 4}%`, background: COLOR(p.score * 4) }} /></div>
            <p className="text-sm text-slate-400">{p.note}</p>
          </div>))}
      </div>
    </div>
  )
}
