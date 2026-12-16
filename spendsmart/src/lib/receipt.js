// Receipt scanning: image -> OCR text (tesseract.js, in the browser) -> structured fields.
import { ymd } from './format'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONEY = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/gi

const MERCHANTS = [
  [/swiggy|zomato|domino|pizza|mcdonald|kfc|burger|starbucks|cafe|café|restaurant|biryani|bakery|dhaba|hotel|kitchen|dunkin|subway|chai/i, 'Food'],
  [/bigbasket|dmart|d-mart|blinkit|zepto|instamart|reliance (fresh|smart)|more retail|big bazaar|nature'?s basket|grocer|supermarket|kirana|mart\b/i, 'Food'],
  [/uber|ola\b|rapido|metro|irctc|redbus|petrol|diesel|fuel|bpcl|hpcl|indian ?oil|shell|nayara|fastag|parking|cab/i, 'Transport'],
  [/apollo|medplus|pharm|medic|clinic|hospital|diagnostic|lab\b|netmeds|1mg|dental|chemist/i, 'Health'],
  [/pvr|inox|bookmyshow|cinema|movie|netflix|spotify|gaming|multiplex/i, 'Entertainment'],
  [/airtel|jio|vodafone|bsnl|electricity|bescom|water|broadband|recharge|gas|insurance|postpaid/i, 'Bills'],
  [/makemytrip|goibibo|oyo|airlines|indigo|air india|vistara|resort|airbnb/i, 'Travel'],
  [/amazon|flipkart|myntra|ajio|croma|decathlon|lifestyle|westside|pantaloons|zara|h&m|nykaa|reliance digital|ikea/i, 'Shopping']
]
const SKIP_MERCHANT = /receipt|invoice|tax|gstin|gst\b|tel|phone|ph[:.]|mob|bill|cash|order|table|date|time|www\.|\.com|address|road|street|\bst\b|floor|bangalore|bengaluru|mumbai|delhi|chennai|hyderabad|pin|customer|welcome|thank/i

export function guessCategory(text) {
  for (const [re, cat] of MERCHANTS) if (re.test(text)) return cat
  return null
}

const num = s => Number(String(s).replace(/,/g, ''))
const moneyIn = line => [...line.matchAll(MONEY)].map(m => num(m[1])).filter(n => Number.isFinite(n))

function findDate(lines) {
  const today = new Date(), maxY = today.getFullYear() + 1
  const cands = []
  lines.forEach((line, idx) => {
    const l = line.toLowerCase()
    const push = (y, m, d) => {
      if (y < 100) y += 2000
      const dt = new Date(y, m - 1, d)
      if (y >= 2015 && y <= maxY && m >= 1 && m <= 12 && dt.getMonth() === m - 1 && dt <= new Date(today.getTime() + 864e5)) cands.push({ date: ymd(dt), score: (/date|dt|dated/.test(l) ? 2 : 0) - idx * 0.01 })
    }
    for (const m of l.matchAll(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) push(+m[1], +m[2], +m[3])
    for (const m of l.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g)) push(+m[3], +m[2], +m[1]) // day-first (India)
    for (const m of l.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*[\s,.-]+(\d{2,4})\b/g)) { const mi = MONTHS.indexOf(m[2]); if (mi >= 0) push(+m[3], mi + 1, +m[1]) }
    for (const m of l.matchAll(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/g)) { const mi = MONTHS.indexOf(m[1]); if (mi >= 0) push(+m[3], mi + 1, +m[2]) }
  })
  cands.sort((a, b) => b.score - a.score)
  return cands[0]?.date || null
}

const TOTAL_RANK = [
  [/grand\s*total|net\s*(amount|payable|total)|amount\s*(payable|due)|total\s*(amount|payable|due|bill)|bill\s*amount|to\s*pay|amount\s*paid|balance\s*due/i, 3],
  [/\btotal\b/i, 2]
]
const NOT_TOTAL = /sub\s*-?\s*total|total\s*(qty|quantity|items?|savings?|discount)|discount|saving|cgst|sgst|igst|\btax|round/i

export function parseReceiptText(raw) {
  const lines = String(raw || '').split(/\r?\n/).map(l => l.replace(/[|_]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean)
  const joined = lines.join('\n')

  // Total
  let best = null
  lines.forEach((line, i) => {
    if (NOT_TOTAL.test(line)) return
    const rank = TOTAL_RANK.find(([re]) => re.test(line))
    if (!rank) return
    let vals = moneyIn(line)
    if (!vals.length && lines[i + 1] && !NOT_TOTAL.test(lines[i + 1])) vals = moneyIn(lines[i + 1])
    if (!vals.length) return
    const v = vals[vals.length - 1]
    if (!best || rank[1] > best.rank || (rank[1] === best.rank && v > best.v)) best = { v, rank: rank[1] }
  })
  let amount = best?.v ?? null
  let amountSource = best ? 'labelled total' : null
  if (amount === null) {
    const all = lines.flatMap(l => /\d{6,}|gstin|phone|tel/i.test(l) ? [] : moneyIn(l)).filter(n => n > 0 && n < 1e6)
    if (all.length) { amount = Math.max(...all); amountSource = 'largest amount' }
  }

  // Tax
  const tax = lines.filter(l => /\b(cgst|sgst|igst|vat|service tax|gst)\b/i.test(l) && !/gstin|gst\s*(no|number|reg)/i.test(l))
    .reduce((s, l) => s + (moneyIn(l.replace(/\d+(\.\d+)?\s*%/g, '')).slice(-1)[0] || 0), 0)

  // Merchant
  const known = joined.match(/swiggy|zomato|bigbasket|dmart|d-mart|blinkit|zepto|amazon|flipkart|myntra|uber|ola|rapido|apollo|medplus|starbucks|mcdonald'?s|domino'?s|kfc|decathlon|croma|reliance \w+|pvr|inox|bookmyshow|airtel|jio/i)
  let merchant = known ? known[0].replace(/\b\w/g, c => c.toUpperCase()) : ''
  if (!merchant) {
    const top = lines.slice(0, 6).find(l => (l.match(/[A-Za-z]/g) || []).length >= 3 && !SKIP_MERCHANT.test(l) && !/^\W*\d/.test(l))
    merchant = top ? top.replace(/[^A-Za-z0-9&'.\- ]/g, '').trim().replace(/\b(\w)(\w*)/g, (_, a, b) => a.toUpperCase() + (b === b.toUpperCase() ? b.toLowerCase() : b)) : ''
  }

  const date = findDate(lines)
  const cat = guessCategory(merchant + ' ' + joined)

  const items = []
  lines.forEach(l => {
    if (NOT_TOTAL.test(l) || /\btotal\b|amount|change|cash|card|upi|paid|gstin|phone|tel/i.test(l)) return
    const m = l.match(/^(.*?[A-Za-z]{2}.*?)\s+(?:[x*@]?\s*\d+\s+)?(?:₹|rs\.?)?\s*(\d+(?:,\d{3})*\.\d{2})$/i)
    if (m && items.length < 15) items.push({ name: m[1].replace(/\s+\d+\s*$/, '').trim(), price: num(m[2]) })
  })

  return {
    merchant, date, amount, tax: tax || null, category: cat || 'Shopping', items,
    confidence: {
      merchant: merchant ? (known ? 'high' : 'medium') : 'low',
      date: date ? 'high' : 'low',
      amount: amount === null ? 'low' : amountSource === 'labelled total' ? 'high' : 'medium',
      category: cat ? 'medium' : 'low'
    }
  }
}

/* ------------------------------------------------------------ OCR plumbing */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image()
    img.onload = () => res({ img, url }); img.onerror = () => rej(new Error('Could not read that image file.'))
    img.src = url
  })
}

/** Returns { ocrCanvas (grayscale, contrast boosted), thumb (small JPEG data URL for storing with the transaction) } */
export async function prepareImage(file) {
  const { img, url } = await loadImage(file)
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height)) || 1
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c }
  const c = mk(img.width * scale, img.height * scale), g = c.getContext('2d')
  g.drawImage(img, 0, 0, c.width, c.height)
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data
  for (let i = 0; i < p.length; i += 4) {
    const v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]
    const o = Math.max(0, Math.min(255, (v - 128) * 1.35 + 128))
    p[i] = p[i + 1] = p[i + 2] = o
  }
  g.putImageData(d, 0, 0)
  const ts = Math.min(1, 700 / Math.max(img.width, img.height)), t = mk(img.width * ts, img.height * ts)
  t.getContext('2d').drawImage(img, 0, 0, t.width, t.height)
  URL.revokeObjectURL(url)
  return { ocrCanvas: c, thumb: t.toDataURL('image/jpeg', 0.7) }
}

export const OCR_AVAILABLE = !import.meta.env.VITE_PREVIEW

async function viaApi(file) {
  const base = import.meta.env.VITE_AI_API_URL
  if (!base) return null
  const fd = new FormData(); fd.append('file', file)
  const r = await fetch(base.replace(/\/$/, '') + '/ai/scan-receipt', { method: 'POST', body: fd })
  if (!r.ok) throw new Error('AI scanner returned ' + r.status)
  const j = await r.json()
  const cat = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Travel'].includes(j.category) ? j.category : 'Shopping'
  return {
    merchant: j.merchant || '', date: j.date || null, amount: j.total_amount ?? null, tax: j.tax_amount || null, category: cat,
    items: (j.items || []).map(i => ({ name: i.name, price: i.price })), text: '(read by Gemini vision)',
    confidence: { merchant: 'high', date: j.date ? 'high' : 'low', amount: 'high', category: 'medium' }
  }
}

export async function scanReceiptFile(file, onProgress = () => {}) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image (JPG, PNG or WebP). For PDFs, paste the text instead.')
  const { ocrCanvas, thumb } = await prepareImage(file)
  try {
    const api = await viaApi(file)
    if (api) return { ...api, thumb, engine: 'Gemini vision API' }
  } catch { /* fall back to in-browser OCR */ }
  if (import.meta.env.VITE_PREVIEW) throw new Error('In-browser OCR is switched off in this hosted preview. Use “Paste receipt text” or run the app locally for image scanning.')
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, { logger: m => { if (m.status === 'recognizing text') onProgress(m.progress) } })
  try {
    const { data } = await worker.recognize(ocrCanvas)
    return { ...parseReceiptText(data.text), text: data.text, thumb, engine: 'Tesseract OCR (in your browser)' }
  } finally { await worker.terminate() }
}

export const SAMPLE_RECEIPT = `BIG BASKET FRESH MART
12, MG Road, Bengaluru 560001
GSTIN: 29ABCDE1234F1Z5
Date: 14/12/2026   Time: 18:42
Bill No: 004512
Tomatoes 1kg        48.00
Amul Milk 2 x 29    58.00
Basmati Rice 5kg   545.00
Paneer 200g         95.00
Sub Total          746.00
CGST 2.5%           18.65
SGST 2.5%           18.65
Grand Total        783.30
Paid by UPI
Thank you, visit again!`
