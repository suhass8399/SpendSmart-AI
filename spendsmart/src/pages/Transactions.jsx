import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ScanLine, Plus, Search, Pencil, Trash2, Paperclip, X } from 'lucide-react'
import { useStore } from '../context/Store'
import InlineAssistant from '../components/InlineAssistant'
import TxModal from '../components/TxModal'
import { CATS } from '../data/seed'
import { fmt, dateLabel } from '../lib/format'
export default function Transactions() {
  const { tx, add, update, remove } = useStore()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || ''), [type, setType] = useState('all'), [cat, setCat] = useState('all'), [from, setFrom] = useState(''), [to, setTo] = useState('')
  const [modal, setModal] = useState(null), [preview, setPreview] = useState(null), [confirm, setConfirm] = useState(null)
  const rows = useMemo(() => tx.filter(t => (type === 'all' || t.type === type) && (cat === 'all' || t.cat === cat) && (!from || t.date >= from) && (!to || t.date <= to) && t.title.toLowerCase().includes(q.toLowerCase())), [tx, q, type, cat, from, to])
  const inc = rows.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0), exp = rows.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
  const save = t => { t.id ? update(t) : add(t); setModal(null) }
  return (<div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold text-white">Transactions</h1><p className="text-slate-400">{rows.length} shown · <span className="text-mint">+{fmt(inc)}</span> in · <span className="text-rose">-{fmt(exp)}</span> out</p></div>
      <div className="flex gap-2"><Link to="/scan" className="btn-ghost"><ScanLine size={18} />Scan receipt</Link><button className="btn-primary" onClick={() => setModal({})}><Plus size={18} />Add transaction</button></div></div>
    <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div className="relative lg:col-span-2"><Search size={16} className="absolute left-3 top-3.5 text-slate-500" /><input className="field pl-9" placeholder="Search transactions" value={q} onChange={e => setQ(e.target.value)} /></div>
      <select className="field" value={type} onChange={e => setType(e.target.value)}><option value="all">Income and expenses</option><option value="income">Income</option><option value="expense">Expenses</option></select>
      <select className="field" value={cat} onChange={e => setCat(e.target.value)}><option value="all">All categories</option>{Object.keys(CATS).map(c => <option key={c}>{c}</option>)}</select>
      <div className="flex gap-2"><input type="date" aria-label="From" className="field" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" aria-label="To" className="field" value={to} onChange={e => setTo(e.target.value)} /></div></div>
    <div className="card !p-0 overflow-hidden">
      {rows.length === 0 ? <p className="p-10 text-center text-slate-400">{tx.length === 0 ? 'No transactions yet. Click "Add transaction" to record your first entry.' : 'No transactions match these filters. Clear a filter or add a new transaction.'}</p> :
        <ul className="divide-y divide-line">{rows.map(t => <li key={t.id} className="flex items-center gap-3 px-4 py-3 transition hover:bg-ink-800/60 sm:px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-bold text-ink-950" style={{ background: CATS[t.cat].color }}>{t.cat.slice(0, 2)}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-slate-100">{t.title}</p><p className="text-xs text-slate-500">{t.cat} · {dateLabel(t.date)}</p></div>
          {t.receipt && <button onClick={() => setPreview(t.receipt)} className="text-sky" aria-label="View receipt"><Paperclip size={16} /></button>}
          <span className={`w-24 text-right font-semibold ${t.type === 'income' ? 'text-mint' : 'text-slate-200'}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)}</span>
          <button onClick={() => setModal(t)} className="text-slate-500 hover:text-white" aria-label="Edit"><Pencil size={16} /></button>
          <button onClick={() => setConfirm(t.id)} className="text-slate-500 hover:text-rose" aria-label="Delete"><Trash2 size={16} /></button></li>)}</ul>}</div>
    <InlineAssistant
        title="Ask AI About Your Transactions"
        subtitle="Check total spending, income, top categories, or affordability based on your recorded transactions."
        prompts={['What is my total balance?', 'How much did I spend this month?', 'Where did I spend the most?']}
      />
      {modal && <TxModal initial={modal.id ? modal : null} onSave={save} onClose={() => setModal(null)} />}
    {confirm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"><div className="card max-w-sm animate-pop space-y-4 !bg-ink-900"><h2 className="text-lg font-bold text-white">Delete this transaction?</h2><p className="text-sm text-slate-400">This removes it from your totals and can’t be undone.</p>
      <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setConfirm(null)}>Keep it</button><button className="btn bg-rose text-ink-950" onClick={() => { remove(confirm); setConfirm(null) }}>Delete transaction</button></div></div></div>}
    {preview && <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={() => setPreview(null)}><div className="card max-w-md animate-pop !bg-ink-900"><div className="mb-3 flex justify-between"><p className="truncate text-sm text-white">{preview.name}</p><X size={18} /></div>
      {preview.url?.startsWith('data:image') ? <img src={preview.url} alt="Receipt" className="max-h-96 rounded-xl" /> : <p className="text-sm text-slate-400">Preview isn’t available for this file type or size.</p>}</div></div>}
  </div>)
}
