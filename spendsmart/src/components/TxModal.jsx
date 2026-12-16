import { useState } from 'react'
import { X, Paperclip } from 'lucide-react'
import { EXPENSE_CATS, INCOME_CATS } from '../data/seed'
import { isoToday } from '../lib/format'
export default function TxModal({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial || { title: '', amount: '', type: 'expense', cat: 'Food', date: isoToday(), receipt: null })
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const cats = f.type === 'income' ? INCOME_CATS : EXPENSE_CATS
  const pick = e => { const file = e.target.files[0]; if (!file) return
    const rd = new FileReader(); rd.onload = () => set('receipt', { name: file.name, url: file.size < 400000 ? rd.result : null }); rd.readAsDataURL(file) }
  const submit = e => { e.preventDefault(); onSave({ ...f, amount: Math.abs(+f.amount) }) }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={e => e.stopPropagation()} className="card w-full max-w-md animate-pop space-y-4 !bg-ink-900">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold text-white">{initial ? 'Edit transaction' : 'Add transaction'}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} className="text-slate-400" /></button></div>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-ink-800 p-1">
          {['expense', 'income'].map(t => <button type="button" key={t} onClick={() => setF(p => ({ ...p, type: t, cat: (t === 'income' ? INCOME_CATS : EXPENSE_CATS)[0] }))}
            className={`rounded-lg py-2 text-sm font-semibold capitalize transition ${f.type === t ? (t === 'income' ? 'bg-mint text-ink-950' : 'bg-iris text-white') : 'text-slate-400'}`}>{t}</button>)}
        </div>
        <input required className="field" placeholder="Description" value={f.title} onChange={e => set('title', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <input required type="number" min="1" className="field" placeholder="Amount (₹)" value={f.amount} onChange={e => set('amount', e.target.value)} />
          <input required type="date" className="field" value={f.date} onChange={e => set('date', e.target.value)} />
        </div>
        <select className="field" value={f.cat} onChange={e => set('cat', e.target.value)}>{cats.map(c => <option key={c}>{c}</option>)}</select>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line p-3 text-sm text-slate-400 transition hover:border-sky">
          <Paperclip size={18} /><span className="truncate">{f.receipt ? f.receipt.name : 'Attach a receipt (image or PDF)'}</span>
          <input type="file" accept="image/*,.pdf" className="hidden" onChange={pick} /></label>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary">Save transaction</button></div>
      </form></div>)
}
