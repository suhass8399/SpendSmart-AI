import { useState } from 'react'
import { Flame, Trophy, Trash2, Play } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill } from '../components/ui'
import { challengeState, badges, dailyDiscretionary, CHALLENGE_MODES } from '../lib/finance'
import { fmt, dateLabel } from '../lib/format'

const DAY = { clean: 'bg-mint text-ink-950', today: 'bg-mint/30 text-mint ring-2 ring-mint', broken: 'bg-rose text-ink-950', upcoming: 'bg-ink-800 text-slate-500' }

export default function Challenges() {
  const { tx, challenges, startChallenge, removeChallenge } = useStore()
  const [mode, setMode] = useState('essentials')
  const avg = dailyDiscretionary(tx)
  const states = challenges.map(c => [c, challengeState(c, tx, new Date(), avg)])
  const hasActive = states.some(([, s]) => s.status === 'active')
  const pts = states.reduce((s, [, st]) => s + st.points, 0)
  const bs = badges(states.map(([, s]) => s))
  return (
    <div className="space-y-6">
      <PageHeader title="No-Spend Challenge" sub="Commit to 7 or 30 days without non-essential spending. Progress tracks itself from the transactions you log." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Reward points" value={pts} tone="text-amber" />
        <Stat label="Best streak" value={`${Math.max(0, ...states.map(([, s]) => s.best))} days`} />
        <Stat label="Est. not spent" value={fmt(states.reduce((s, [, st]) => s + st.saved, 0))} tone="text-mint" sub={avg ? `at your usual ${fmt(avg)}/day` : 'log more spending for an estimate'} />
      </div>
      <div className="card space-y-3">
        <h2 className="text-lg font-bold text-white">Start a challenge</h2>
        <div className="grid gap-2 sm:grid-cols-2">{Object.entries(CHALLENGE_MODES).map(([k, m]) => (
          <button key={k} onClick={() => setMode(k)} className={`rounded-xl border p-3 text-left text-sm transition ${mode === k ? 'border-iris bg-iris/10' : 'border-line'}`}><p className="font-semibold text-white">{m.label}</p><p className="text-slate-400">{m.hint}</p></button>))}</div>
        <div className="flex flex-wrap gap-2">
          {[7, 30].map(d => <button key={d} disabled={hasActive} className="btn-primary disabled:opacity-40" onClick={() => startChallenge(d, mode)}><Play size={16} />Start {d}-day challenge</button>)}
          {hasActive && <span className="self-center text-sm text-slate-400">Finish your active challenge first.</span>}
        </div>
      </div>
      {states.map(([c, s]) => (
        <div key={c.id} className="card space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Flame className={s.streak ? 'text-amber' : 'text-slate-600'} />
            <div className="flex-1"><p className="font-bold text-white">{c.days}-day {CHALLENGE_MODES[c.mode]?.label.toLowerCase()} challenge</p><p className="text-sm text-slate-400">Started {dateLabel(c.startDate)} · streak {s.streak} · {s.slips} slip{s.slips === 1 ? '' : 's'} · {s.daysLeft} day{s.daysLeft === 1 ? '' : 's'} left</p></div>
            <Pill tone={s.status === 'perfect' ? 'good' : s.status === 'finished' ? 'medium' : 'low'}>{s.status === 'perfect' ? 'Perfect! +bonus' : s.status === 'finished' ? 'Finished' : 'Active'}</Pill>
            <span className="num font-bold text-amber">{s.points} pts</span>
            <button onClick={() => removeChallenge(c.id)} aria-label="Delete challenge" className="text-slate-500 hover:text-rose"><Trash2 size={16} /></button>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-gradient-to-r from-iris to-mint" style={{ width: `${s.progress * 100}%` }} /></div>
          <div className="flex flex-wrap gap-1.5">{s.days.map(d => <div key={d.n} title={d.status === 'broken' ? `${d.date}: spent ${fmt(d.spent)}` : d.date} className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-bold ${DAY[d.status]}`}>{d.n}</div>)}</div>
        </div>))}
      <div className="card"><h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white"><Trophy size={18} className="text-amber" />Badges</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{bs.map(b => <div key={b.id} className={`rounded-xl border border-line p-3 text-sm ${b.earned ? 'bg-ink-800' : 'opacity-40 grayscale'}`}><p className="text-2xl">{b.icon}</p><p className="font-semibold text-white">{b.name}</p><p className="text-xs text-slate-400">{b.desc}</p></div>)}</div></div>
    </div>
  )
}
