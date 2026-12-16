import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, RotateCcw } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Stat, Pill } from '../components/ui'
import { advise } from '../lib/advisor'
import { baseline, forecast } from '../lib/finance'
import { fmt } from '../lib/format'

const CHIPS = ['Can I afford a ₹15,000 phone next month?', 'What if I save ₹2,000 every month for a year?', 'Where can I cut spending?', 'How is my financial health?', 'What will I spend next month?', 'Anything unusual in my spending?']
const VERDICT = { yes: ['good', 'Looks good'], tight: ['medium', 'Tight'], no: ['high', 'Not advisable'] }

export default function Advisor() {
  const store = useStore()
  const base = baseline(store.tx), f = forecast(store.tx, store.bills)
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState([{ id: 0, role: 'bot', text: 'Hi! I look at your income, expenses, savings, upcoming bills and goals before I answer. Try: “Can I afford a ₹15,000 phone next month?”' }])
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const ask = q => {
    const text = q.trim(); if (!text) return
    const r = advise(text, store) || { text: 'I can help with affordability, next-month forecasts, unusual spending, subscriptions, goals, savings ideas and your health score. Try one of the suggestions below.', verdict: 'info' }
    setMsgs(m => [...m, { id: m.length, role: 'user', text }, { id: m.length + 1, role: 'bot', ...r }])
    setInput('')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="AI Financial Advisor" sub="Ask money questions in plain language. Answers are calculated from your own transactions, bills and goals — nothing leaves your browser." />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Avg monthly income" value={fmt(base.income)} tone="text-mint" />
        <Stat label="Avg monthly spend" value={fmt(base.expense)} />
        <Stat label="Monthly surplus" value={fmt(base.income - base.expense)} tone={base.income - base.expense >= 0 ? 'text-mint' : 'text-rose'} />
        <Stat label="Predicted next month" value={fmt(f.total)} sub={`${f.confidence} confidence`} />
      </div>
      <div className="card flex h-[520px] flex-col !p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="flex items-center gap-2 font-display font-bold text-white"><Sparkles size={16} className="text-iris" />Advisor</span>
          <button className="text-slate-400 hover:text-white" aria-label="Clear chat" onClick={() => setMsgs(m => m.slice(0, 1))}><RotateCcw size={15} /></button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
          {msgs.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}>
              <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${m.role === 'user' ? 'rounded-br-sm bg-iris text-white' : 'rounded-bl-sm border border-line bg-ink-800'}`}>
                {VERDICT[m.verdict] && <div className="mb-1.5"><Pill tone={VERDICT[m.verdict][0]}>{VERDICT[m.verdict][1]}</Pill></div>}
                {m.text}
                {m.facts && <dl className="mt-2.5 space-y-1 border-t border-line pt-2 text-xs">{m.facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-400">{k}</dt><dd className="font-semibold text-slate-100">{v}</dd></div>)}</dl>}
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="flex gap-1.5 overflow-x-auto border-t border-line/60 px-3 py-2">
          {CHIPS.map(c => <button key={c} onClick={() => ask(c)} className="shrink-0 rounded-full border border-line bg-ink-800 px-3 py-1 text-xs text-slate-300 hover:border-iris hover:text-white">{c}</button>)}
        </div>
        <form onSubmit={e => { e.preventDefault(); ask(input) }} className="flex gap-2 border-t border-line p-3">
          <input className="field" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about affordability, goals, savings…" aria-label="Ask the advisor" />
          <button className="btn-primary shrink-0" aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
    </div>
  )
}
