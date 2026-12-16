import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ScanLine, Upload, Camera, FileText, Check, Loader2, Wand2 } from 'lucide-react'
import { useStore } from '../context/Store'
import { PageHeader, Pill } from '../components/ui'
import { scanReceiptFile, parseReceiptText, SAMPLE_RECEIPT, OCR_AVAILABLE } from '../lib/receipt'
import { EXPENSE_CATS } from '../data/seed'
import { fmt, isoToday } from '../lib/format'

const CONF = { high: 'good', medium: 'medium', low: 'high' }

export default function Scan() {
  const { add } = useStore()
  const [tab, setTab] = useState(OCR_AVAILABLE ? 'image' : 'text')
  const [busy, setBusy] = useState(false), [progress, setProgress] = useState(0)
  const [err, setErr] = useState(''), [text, setText] = useState('')
  const [res, setRes] = useState(null), [form, setForm] = useState(null), [saved, setSaved] = useState(false)
  const fileRef = useRef(null), camRef = useRef(null)

  const show = r => {
    setRes(r); setSaved(false)
    setForm({ title: r.merchant || '', amount: r.amount ?? '', date: r.date || isoToday(), cat: EXPENSE_CATS.includes(r.category) ? r.category : 'Shopping' })
  }
  const onFile = async e => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setErr(''); setBusy(true); setProgress(0); setRes(null)
    try { show(await scanReceiptFile(file, setProgress)) } catch (x) { setErr(x.message || 'Scanning failed.') } finally { setBusy(false) }
  }
  const onText = () => { setErr(''); show({ ...parseReceiptText(text), text, engine: 'Text parser', thumb: null }) }
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const valid = form && form.title.trim() && +form.amount > 0 && form.date
  const save = () => {
    add({ title: form.title.trim(), amount: Math.abs(+form.amount), type: 'expense', cat: form.cat, date: form.date, receipt: res.thumb ? { name: 'scanned-receipt.jpg', url: res.thumb } : null })
    setSaved(true)
  }
  const reset = () => { setRes(null); setForm(null); setSaved(false); setText(''); setErr('') }

  return (
    <div className="space-y-6">
      <PageHeader title="Smart Receipt Scanner" sub="Upload a receipt photo. The amount, date, merchant and category are read for you — check them, then save.">
        <Link to="/transactions" className="btn-ghost">Back to transactions</Link>
      </PageHeader>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-ink-800 p-1 sm:max-w-sm">
        {[['image', 'Scan image', Upload], ['text', 'Paste text', FileText]].map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${tab === k ? 'bg-iris text-white' : 'text-slate-400'}`}><I size={15} />{l}</button>)}
      </div>

      {!res && tab === 'image' && (
        <div className="card flex flex-col items-center gap-4 border-dashed py-12 text-center">
          {busy ? <><Loader2 className="animate-spin text-iris" size={32} /><p className="text-slate-300">Reading receipt… {Math.round(progress * 100)}%</p>
            <div className="h-2 w-56 overflow-hidden rounded-full bg-ink-700"><div className="h-full bg-iris transition-all" style={{ width: `${progress * 100}%` }} /></div><p className="text-xs text-slate-500">First scan downloads the OCR engine (~10 MB), later ones are faster.</p></> : <>
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-iris/15 text-iris"><ScanLine size={26} /></div>
            <p className="max-w-sm text-sm text-slate-400">Take a clear, well-lit photo with the whole receipt in frame. JPG, PNG or WebP.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn-primary" onClick={() => fileRef.current.click()}><Upload size={16} />Choose image</button>
              <button className="btn-ghost sm:hidden" onClick={() => camRef.current.click()}><Camera size={16} />Take photo</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} data-testid="receipt-file" />
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} /></>}
        </div>)}

      {!res && tab === 'text' && (
        <div className="card space-y-3">
          <p className="text-sm text-slate-400">Paste the text of a receipt, e-bill or SMS — handy for emailed invoices.</p>
          <textarea className="field h-52 font-mono text-xs" value={text} onChange={e => setText(e.target.value)} placeholder="Paste receipt text here…" aria-label="Receipt text" />
          <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={!text.trim()} onClick={onText}><Wand2 size={16} />Extract details</button><button className="btn-ghost" onClick={() => setText(SAMPLE_RECEIPT)}>Use sample receipt</button></div>
        </div>)}

      {err && <p role="alert" className="rounded-xl border border-rose/30 bg-rose/10 p-3 text-sm text-rose">{err}</p>}

      {res && form && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card space-y-4">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Extracted details</h2><span className="text-xs text-slate-500">{res.engine}</span></div>
            <Row label="Merchant" c={res.confidence.merchant}><input className="field" value={form.title} onChange={e => set('title', e.target.value)} aria-label="Merchant" /></Row>
            <div className="grid grid-cols-2 gap-3">
              <Row label="Amount (₹)" c={res.confidence.amount}><input className="field" type="number" min="0" step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} aria-label="Amount" /></Row>
              <Row label="Date" c={res.confidence.date}><input className="field" type="date" value={form.date} onChange={e => set('date', e.target.value)} aria-label="Date" /></Row>
            </div>
            <Row label="Category" c={res.confidence.category}><select className="field" value={form.cat} onChange={e => set('cat', e.target.value)} aria-label="Category">{EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}</select></Row>
            {res.tax ? <p className="text-xs text-slate-500">Tax detected: {fmt(res.tax)} (included in total)</p> : null}
            {(res.confidence.amount === 'low' || res.confidence.date === 'low') && <p className="text-xs text-amber">Some fields couldn’t be read with confidence — please check them before saving.</p>}
            {saved ? <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mint/10 p-3 text-sm text-mint"><Check size={18} />Saved to your transactions.<Link to="/transactions" className="underline">View</Link><button onClick={reset} className="underline">Scan another</button></div>
              : <div className="flex gap-2"><button className="btn-primary" disabled={!valid} onClick={save}><Check size={16} />Save as transaction</button><button className="btn-ghost" onClick={reset}>Discard</button></div>}
          </div>
          <div className="space-y-4">
            {res.thumb && <div className="card"><img src={res.thumb} alt="Scanned receipt" className="mx-auto max-h-72 rounded-xl" /></div>}
            {res.items?.length > 0 && <div className="card"><h3 className="mb-2 font-bold text-white">Line items</h3><ul className="space-y-1 text-sm">{res.items.map((i, k) => <li key={k} className="flex justify-between"><span className="text-slate-300">{i.name}</span><span className="text-slate-400">{fmt(i.price)}</span></li>)}</ul></div>}
            <details className="card text-sm"><summary className="cursor-pointer text-slate-300">Raw text read from the receipt</summary><pre className="mt-2 whitespace-pre-wrap text-xs text-slate-500">{res.text}</pre></details>
          </div>
        </div>)}
    </div>
  )
}
const Row = ({ label, c, children }) => <label className="block text-sm text-slate-400"><span className="mb-1 flex items-center justify-between">{label}<Pill tone={CONF[c]}>{c === 'high' ? 'confident' : c === 'medium' ? 'check' : 'verify'}</Pill></span>{children}</label>
