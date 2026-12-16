import { useState } from 'react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { useStore } from '../context/Store'
import { PageHeader, Stat, tip, axis } from '../components/ui'
import { simulateSaving, emi, baseline, ctxOf, avg } from '../lib/finance'
import { EXPENSE_CATS } from '../data/seed'
import { fmt, short } from '../lib/format'

const num = v => Math.max(0, Number(v) || 0)
const MODES = [['save', 'Save every month'], ['cut', 'Cut a category'], ['buy', 'Big purchase']]

export default function Simulator() {
  const { tx } = useStore()
  const base = baseline(tx), surplus = base.income - base.expense
  const [mode, setMode] = useState('save')
  const [monthly, setMonthly] = useState('2000'), [months, setMonths] = useState('12'), [rate, setRate] = useState('6')
  const [cat, setCat] = useState('Food'), [pct, setPct] = useState('20')
  const [price, setPrice] = useState('50000'), [emiMonths, setEmiMonths] = useState('12'), [emiRate, setEmiRate] = useState('14')

  const c = ctxOf(tx)
  const catAvg = avg((c.completed.slice(-3).length ? c.completed.slice(-3) : [c.curKey]).map(k => c.months[k].byCat[cat] || 0))
  const saveAmt = mode === 'cut' ? Math.round(catAvg * Math.min(100, num(pct)) / 100) : num(monthly)
  const sim = simulateSaving({ monthly: saveAmt, months: num(months) || 1, rate: num(rate) })
  const e = emi(num(price), num(emiRate), num(emiMonths) || 1)
  const savingMonths = surplus > 0 ? Math.ceil(num(price) / surplus) : null
  const after = surplus - saveAmt

  return (
    <div className="space-y-6">
      <PageHeader title="What-If Simulator" sub="Try a financial decision before you make it. Nothing here changes your real data." />
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-ink-800 p-1 sm:max-w-lg">
        {MODES.map(([k, l]) => <button key={k} onClick={() => setMode(k)} className={`rounded-lg py-2 text-sm font-semibold transition ${mode === k ? 'bg-iris text-white' : 'text-slate-400'}`}>{l}</button>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card space-y-4 lg:col-span-2">
          {mode === 'save' && <><Field label="Save per month (₹)" v={monthly} set={setMonthly} /><Field label="For how many months" v={months} set={setMonths} /><Field label="Annual return % (0 for cash)" v={rate} set={setRate} /></>}
          {mode === 'cut' && <>
            <label className="block text-sm text-slate-400">Category<select className="field mt-1" value={cat} onChange={e => setCat(e.target.value)}>{EXPENSE_CATS.map(x => <option key={x}>{x}</option>)}</select></label>
            <Field label="Reduce by %" v={pct} set={setPct} /><Field label="For how many months" v={months} set={setMonths} /><Field label="Annual return %" v={rate} set={setRate} />
            <p className="text-xs text-slate-500">You average {fmt(catAvg)}/month on {cat}.</p></>}
          {mode === 'buy' && <><Field label="Price (₹)" v={price} set={setPrice} /><Field label="EMI tenure (months)" v={emiMonths} set={setEmiMonths} /><Field label="EMI interest % per year" v={emiRate} set={setEmiRate} /></>}
        </div>
        <div className="space-y-4 lg:col-span-3">
          {mode !== 'buy' ? (<>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label={`After ${num(months)} months`} value={fmt(sim.final)} tone="text-mint" data-testid="sim-final" />
              <Stat label="You put in" value={fmt(sim.deposited)} />
              <Stat label="Interest earned" value={fmt(sim.interest)} />
            </div>
            <div className="card">
              <p className="mb-2 text-sm text-slate-300">Saving <b className="text-white">{fmt(saveAmt)}</b>/month{mode === 'cut' && ` by cutting ${cat} ${pct}%`}.
                {base.income > 0 && (after >= 0 ? <> Your monthly surplus would drop from {fmt(surplus)} to <b className="text-mint">{fmt(after)}</b> — sustainable.</> : <> That's {fmt(-after)} more than your current surplus of {fmt(surplus)}; you'd need to trim elsewhere.</>)}</p>
              <div className="h-56"><ResponsiveContainer><AreaChart data={sim.series}><CartesianGrid stroke="#1b2644" vertical={false} /><XAxis dataKey="month" {...axis} /><YAxis {...axis} tickFormatter={short} width={48} /><Tooltip {...tip} formatter={v => fmt(v)} labelFormatter={m => `Month ${m}`} />
                <Area dataKey="balance" name="Balance" stroke="#34d399" fill="#34d399" fillOpacity={0.15} /><Area dataKey="deposits" name="Deposits" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.1} /></AreaChart></ResponsiveContainer></div>
            </div></>) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="card space-y-1"><p className="text-xs uppercase tracking-wide text-slate-500">Option A · Pay with EMI</p><p className="num text-2xl font-bold text-white">{fmt(e)}<span className="text-sm text-slate-400"> /month</span></p>
                <p className="text-sm text-slate-400">Total {fmt(e * num(emiMonths))} — {fmt(e * num(emiMonths) - num(price))} extra in interest.</p>
                {base.income > 0 && <p className="text-sm text-slate-400">Leaves a surplus of {fmt(surplus - e)}/month.</p>}</div>
              <div className="card space-y-1"><p className="text-xs uppercase tracking-wide text-slate-500">Option B · Save up first</p><p className="num text-2xl font-bold text-mint">{savingMonths ? `${savingMonths} months` : 'Not yet possible'}</p>
                <p className="text-sm text-slate-400">{savingMonths ? `Saving your full ${fmt(surplus)} monthly surplus. No interest paid.` : 'Your spending currently matches or exceeds income — free up some cash first.'}</p></div>
            </div>)}
        </div>
      </div>
    </div>
  )
}
const Field = ({ label, v, set }) => <label className="block text-sm text-slate-400">{label}<input className="field mt-1" inputMode="decimal" value={v} onChange={e => set(e.target.value)} aria-label={label} /></label>
