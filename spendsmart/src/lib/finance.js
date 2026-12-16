// SpendSmart analytics engine — pure functions, no React, no network.
// Everything runs in the browser on the user's own transactions.
import { EXPENSE_CATS } from '../data/seed'
import { fmt, ymd } from './format'

/* ------------------------------------------------------------------ helpers */
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0)
export const avg = a => (a.length ? sum(a) / a.length : 0)
export const sd = a => {
  if (a.length < 2) return 0
  const m = avg(a)
  return Math.sqrt(sum(a, x => (x - m) ** 2) / (a.length - 1))
}
export const median = a => {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  const h = s.length >> 1
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round50 = n => Math.round(n / 50) * 50
const round100 = n => Math.round(n / 100) * 100
export const parseDate = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5)
export const keyOf = d => ymd(d).slice(0, 7)
export const addMonths = (key, n) => keyOf(new Date(+key.slice(0, 4), +key.slice(5, 7) - 1 + n, 1))
export const monthName = (key, opts = { month: 'short', year: '2-digit' }) =>
  new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, 1).toLocaleString('en-IN', opts)
export const ESSENTIAL = ['Rent', 'Bills', 'Health']
const DISCRETIONARY = ['Food', 'Shopping', 'Entertainment', 'Travel', 'Transport']

const expenses = tx => tx.filter(t => t.type === 'expense')

export function monthStats(tx, key) {
  const m = tx.filter(t => t.date.startsWith(key))
  const byCat = {}
  expenses(m).forEach(t => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount })
  return {
    key,
    income: sum(m.filter(t => t.type === 'income'), t => t.amount),
    expense: sum(expenses(m), t => t.amount),
    byCat,
    count: m.length
  }
}

/** Calendar context: current month, completed months with data, day fraction. */
export function ctxOf(tx, today = new Date()) {
  const curKey = keyOf(today)
  const day = today.getDate()
  const dim = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const keys = [...new Set(tx.map(t => t.date.slice(0, 7)))].filter(k => k < curKey).sort().slice(-6)
  const months = {}
  ;[...keys, curKey, addMonths(curKey, -1)].forEach(k => { months[k] = months[k] || monthStats(tx, k) })
  return { curKey, prevKey: addMonths(curKey, -1), day, dim, frac: day / dim, completed: keys, months }
}

/** Typical monthly income / expense: last 3 completed months, else current-month projection. */
export function baseline(tx, today = new Date()) {
  const c = ctxOf(tx, today)
  const use = c.completed.slice(-3)
  if (use.length) {
    return {
      income: avg(use.map(k => c.months[k].income)),
      expense: avg(use.map(k => c.months[k].expense)),
      n: use.length
    }
  }
  const cur = c.months[c.curKey]
  return { income: cur.income, expense: cur.expense / Math.max(c.frac, 0.25), n: 0 }
}

/* ------------------------------------------------------------ 2. forecasting */
function predictSeries(s) {
  const n = s.length
  if (!n) return 0
  const w = s.map((_, i) => i + 1)
  const wma = s.reduce((acc, v, i) => acc + v * w[i], 0) / sum(w)
  if (n < 3) return wma
  const mx = (n - 1) / 2, my = avg(s)
  const slope = s.reduce((a, v, i) => a + (i - mx) * (v - my), 0) / s.reduce((a, _, i) => a + (i - mx) ** 2, 0)
  const reg = clamp(my + slope * (n - mx), 0, Math.max(...s) * 1.5)
  return 0.5 * reg + 0.5 * wma
}

const billCovered = (b, tx) =>
  expenses(tx).some(t => t.title.toLowerCase().includes(b.name.toLowerCase()) ||
    (t.cat === b.cat && Math.abs(t.amount - b.amount) <= b.amount * 0.1))

export function forecast(tx, bills = [], today = new Date()) {
  const c = ctxOf(tx, today)
  const nextKey = addMonths(c.curKey, 1)
  const hist = c.completed
  const cur = c.months[c.curKey]
  const byCat = {}

  if (hist.length) {
    EXPENSE_CATS.forEach(cat => {
      const v = predictSeries(hist.map(k => c.months[k].byCat[cat] || 0))
      if (v > 0) byCat[cat] = v
    })
  } else {
    Object.entries(cur.byCat).forEach(([cat, v]) => { byCat[cat] = v / Math.max(c.frac, 0.25) })
  }

  // Scheduled bills the history never shows (e.g. a new rent) are added on top.
  let billsAdded = 0
  bills.forEach(b => {
    if (!billCovered(b, tx)) { byCat[b.cat || 'Bills'] = (byCat[b.cat || 'Bills'] || 0) + b.amount; billsAdded += b.amount }
  })

  const total = sum(Object.values(byCat))
  const totals = hist.map(k => c.months[k].expense)
  const band = Math.max(sd(totals), total * 0.08)
  const cv = avg(totals) ? sd(totals) / avg(totals) : 1
  const confidence = hist.length >= 5 && cv < 0.2 ? 'High' : hist.length >= 3 ? 'Medium' : 'Low'
  const last = hist.length ? c.months[hist[hist.length - 1]] : null

  const rows = Object.entries(byCat).map(([cat, predicted]) => {
    const lastV = last ? last.byCat[cat] || 0 : 0
    return { cat, predicted, last: lastV, change: lastV > 0 ? (predicted - lastV) / lastV : null }
  }).sort((a, b) => b.predicted - a.predicted)

  const series = hist.map(k => ({ key: k, label: monthName(k), actual: Math.round(c.months[k].expense) }))
  if (series.length) series[series.length - 1].predicted = series[series.length - 1].actual
  series.push({ key: nextKey, label: monthName(nextKey), predicted: Math.round(total), low: Math.round(Math.max(0, total - band)), high: Math.round(total + band) })

  // This month's likely finish: current pace for discretionary spending, typical amounts for fixed costs.
  let thisMonth = cur.expense
  if (hist.length) {
    thisMonth = sum(EXPENSE_CATS, cat => {
      const typical = predictSeries(hist.map(k => c.months[k].byCat[cat] || 0))
      const now = cur.byCat[cat] || 0
      const pace = c.day >= 7 && DISCRETIONARY.includes(cat) ? Math.min(now / c.frac, typical * 2.5) : 0
      return Math.max(now, typical, pace)
    })
  } else thisMonth = cur.expense / Math.max(c.frac, 0.25)

  return {
    nextKey, total, low: Math.max(0, total - band), high: total + band, confidence, n: hist.length,
    byCat: rows, series, billsAdded, thisMonth, thisMonthSoFar: cur.expense,
    vsLast: last && last.expense ? (total - last.expense) / last.expense : null,
    lastExpense: last ? last.expense : 0
  }
}

/* ------------------------------------------------------- 3. unusual spending */
export function anomalies(tx, today = new Date()) {
  const c = ctxOf(tx, today)
  const items = [], good = []
  const prevHas = tx.some(t => t.date.startsWith(c.prevKey))
  const mtd = key => {
    const out = {}
    expenses(tx).filter(t => t.date.startsWith(key) && +t.date.slice(8, 10) <= c.day)
      .forEach(t => { out[t.cat] = (out[t.cat] || 0) + t.amount })
    return out
  }
  const cur = mtd(c.curKey), prev = mtd(c.prevKey)
  const hist3 = c.completed.slice(-3)
  const compare = []

  EXPENSE_CATS.forEach(cat => {
    const a = cur[cat] || 0, b = prev[cat] || 0
    const everBefore = hist3.some(k => (c.months[k].byCat[cat] || 0) > 0)
    const trailing = hist3.length ? avg(hist3.map(k => c.months[k].byCat[cat] || 0)) * c.frac : 0
    if (a || b) compare.push({ cat, current: a, previous: b })
    if (!prevHas) return
    if (b > 0 && a >= 800 && a / b >= 1.3 && a - b >= 400) {
      const pct = Math.round((a / b - 1) * 100)
      items.push({
        id: 'spike-' + cat, type: 'spike', severity: pct >= 100 ? 'high' : pct >= 60 ? 'medium' : 'low', cat, pct,
        title: `${cat} spending increased by ${pct}% compared to last month`,
        detail: `${fmt(a)} so far vs ${fmt(b)} over the same days last month` + (trailing ? ` (3-month pace: ${fmt(trailing)}).` : '.')
      })
    } else if (b === 0 && a >= 1500 && everBefore) {
      items.push({ id: 'back-' + cat, type: 'spike', severity: 'medium', cat, pct: null,
        title: `${cat} is back after a quiet spell`, detail: `${fmt(a)} this month vs nothing at this point last month.` })
    } else if (b === 0 && a >= 2000 && !everBefore && c.completed.length) {
      items.push({ id: 'new-' + cat, type: 'new', severity: 'low', cat, pct: null,
        title: `New spending in ${cat}`, detail: `${fmt(a)} in a category you haven't used in recent months.` })
    } else if (b - a >= 500 && a / Math.max(b, 1) <= 0.7) {
      good.push({ id: 'down-' + cat, cat, title: `${cat} is down ${Math.round((1 - a / b) * 100)}% vs last month`, detail: `${fmt(a)} vs ${fmt(b)} at the same point — nice work.` })
    }
  })

  // Single unusually large purchases in the last 45 days
  const cutoff = ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 45))
  expenses(tx).filter(t => t.date >= cutoff && t.amount >= 2000).forEach(t => {
    const others = expenses(tx).filter(o => o.cat === t.cat && o.id !== t.id).map(o => o.amount)
    if (others.length < 3) return
    const m = median(others), mean = avg(others)
    if (t.amount > 3 * m && t.amount > mean + 2.5 * sd(others)) {
      items.push({ id: 'large-' + t.id, type: 'large', severity: t.amount > 5 * m ? 'high' : 'medium', cat: t.cat, pct: null, txId: t.id,
        title: `Unusually large ${t.cat} purchase: ${t.title}`,
        detail: `${fmt(t.amount)} is ${(t.amount / m).toFixed(1)}× your typical ${t.cat} transaction (${fmt(m)}).` })
    }
  })

  // Possible duplicate charges
  const ex = expenses(tx).filter(t => t.amount >= 300).sort((a, b) => a.date.localeCompare(b.date))
  ex.forEach((t, i) => {
    const d = ex.slice(i + 1).find(o => o.title.toLowerCase() === t.title.toLowerCase() && o.amount === t.amount && daysBetween(t.date, o.date) <= 2)
    if (d && daysBetween(d.date, ymd(today)) <= 30) {
      items.push({ id: 'dup-' + d.id, type: 'duplicate', severity: 'medium', cat: t.cat, pct: null, txId: d.id,
        title: `Possible duplicate charge: ${t.title}`, detail: `${fmt(t.amount)} charged on ${t.date} and again on ${d.date}.` })
    }
  })

  const rank = { high: 0, medium: 1, low: 2 }
  items.sort((a, b) => rank[a.severity] - rank[b.severity] || (b.pct || 0) - (a.pct || 0))
  return { items, good, compare: compare.sort((a, b) => b.current - a.current), needsHistory: !prevHas, frac: c.frac }
}

/* ------------------------------------------------------- 4. what-if simulator */
export function simulateSaving({ monthly = 0, months = 12, rate = 0, start = 0 }) {
  const r = rate / 1200
  let bal = start
  const series = [{ month: 0, balance: Math.round(start), deposits: Math.round(start) }]
  for (let i = 1; i <= months; i++) {
    bal = bal * (1 + r) + monthly
    series.push({ month: i, balance: Math.round(bal), deposits: Math.round(start + monthly * i) })
  }
  const deposited = start + monthly * months
  return { final: bal, deposited, interest: bal - deposited, series }
}
export const emi = (P, annualRate, n) => {
  const r = annualRate / 1200
  return r ? (P * r * (1 + r) ** n) / ((1 + r) ** n - 1) : P / n
}

/* ----------------------------------------------------------- 7. subscriptions */
const KNOWN = /netflix|spotify|prime|hotstar|disney|sony ?liv|zee5|jio ?cinema|youtube|apple (music|tv|one)|icloud|google one|gym|cult|audible|kindle|chatgpt|openai|claude|notion|linkedin|canva|adobe|microsoft 365|office 365|dropbox|gaana|wynk|saavn|coursera|udemy|duolingo|substack|github|figma|tata ?play|xstream|nord ?vpn|expressvpn|xbox|playstation/i
const GROUPS = {
  'video streaming': /netflix|prime video|amazon prime|hotstar|disney|sony ?liv|zee5|jio ?cinema|youtube|apple tv|xstream/i,
  'music streaming': /spotify|gaana|wynk|saavn|apple music|youtube music/i,
  'cloud storage': /icloud|google one|dropbox/i
}
const NOT_SUB = /\b(rent|emi|loan|electricity|water|gas|insurance|tax|recharge|petrol|diesel|fuel|pharmacy|grocer\w*|movie|dinner|ticket\w*)\b/i
const NEVER_SUB_CATS = ['Rent', 'Food', 'Transport', 'Shopping', 'Travel']
const STOP = /\b(payment|subscription|renewal|monthly|annual|yearly|membership|plan|autopay|upi|bill)\b/g
const normTitle = t => t.toLowerCase().replace(STOP, ' ').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim()
const PERIODS = [[6, 8, 'weekly', 52 / 12], [25, 35, 'monthly', 1], [350, 380, 'yearly', 1 / 12]]

export function detectSubscriptions(tx, today = new Date()) {
  const t0 = ymd(today)
  const groups = {}
  expenses(tx).filter(t => !NOT_SUB.test(t.title) && (!NEVER_SUB_CATS.includes(t.cat) || KNOWN.test(t.title))).forEach(t => {
    const k = normTitle(t.title)
    if (k.length >= 3) (groups[k] = groups[k] || []).push(t)
  })
  const subs = []
  Object.entries(groups).forEach(([key, list]) => {
    list.sort((a, b) => a.date.localeCompare(b.date))
    const last = list[list.length - 1], first = list[0]
    const monthsSeen = new Set(list.map(t => t.date.slice(0, 7))).size
    const med = median(list.map(t => t.amount))
    const gaps = list.slice(1).map((t, i) => daysBetween(list[i].date, t.date))
    const g = median(gaps)
    const stable = list.filter(t => Math.abs(t.amount - med) <= med * 0.1 || t === last).length >= list.length * 0.6
    const per = PERIODS.find(([lo, hi]) => g >= lo && g <= hi)
    const recurring = list.length >= 2 && monthsSeen >= 2 && stable && per
    const named = KNOWN.test(last.title)
    if (!recurring && !named) return
    const periodName = recurring ? per[2] : /annual|yearly|year/i.test(last.title) ? 'yearly' : 'monthly'
    const factor = recurring ? per[3] : periodName === 'yearly' ? 1 / 12 : 1
    const periodDays = { weekly: 7, monthly: 30, yearly: 365 }[periodName]
    const since = daysBetween(last.date, t0)
    const next = new Date(parseDate(last.date).getTime() + periodDays * 864e5)
    const priceChange = list.length >= 2 && first.amount ? (last.amount - first.amount) / first.amount : 0
    subs.push({
      key, name: last.title, cat: last.cat, amount: last.amount, period: periodName,
      monthly: last.amount * factor, count: list.length, total: sum(list, t => t.amount),
      first: first.date, last: last.date, next: ymd(next), active: since <= periodDays * 1.6,
      priceChange: Math.abs(priceChange) >= 0.05 ? priceChange : 0, source: recurring ? 'pattern' : 'name',
      groupName: Object.keys(GROUPS).find(g => GROUPS[g].test(last.title)) || null,
      txIds: list.map(t => t.id), reasons: []
    })
  })
  // Review flags
  subs.forEach(s => {
    const overlap = s.groupName && s.active ? subs.filter(o => o !== s && o.active && o.groupName === s.groupName) : []
    if (overlap.length) s.reasons.push(`Overlaps with ${overlap.map(o => o.name).join(', ')} — same type of service (${s.groupName})`)
    if (s.priceChange > 0) s.reasons.push(`Price went up ${Math.round(s.priceChange * 100)}% since ${s.first.slice(0, 7)}`)
    if (!s.active) s.reasons.push('No recent charge — it may already be cancelled')
    if (s.source === 'name') s.reasons.push('Seen only once — confirm if it renews')
    if (s.period === 'yearly' && s.active) s.reasons.push(`Annual renewal around ${s.next}`)
    if (s.active && s.monthly >= 1000) s.reasons.push('High monthly cost — worth checking usage')
  })
  subs.sort((a, b) => b.monthly - a.monthly)
  const curKey = keyOf(today)
  const subTx = new Set(subs.flatMap(s => s.txIds))
  const thisMonth = sum(tx.filter(t => subTx.has(t.id) && t.date.startsWith(curKey)), t => t.amount)
  const active = subs.filter(s => s.active)
  return { subs, thisMonth, monthly: sum(active, s => s.monthly), yearly: sum(active, s => s.monthly) * 12 }
}

/* ---------------------------------------------------------- 8. goals */
export function goalPlan(goal, surplus = 0, today = new Date()) {
  const remaining = Math.max(0, goal.target - (goal.saved || 0))
  const pct = goal.target > 0 ? clamp((goal.saved || 0) / goal.target, 0, 1) : 0
  if (remaining === 0) return { done: true, remaining, pct: 1 }
  const monthsLeft = goal.deadline ? Math.max(0, Math.ceil(daysBetween(ymd(today), goal.deadline) / 30.44)) : null
  const needed = monthsLeft ? remaining / monthsLeft : monthsLeft === 0 ? remaining : null
  const suggested = Math.max(500, round100(Math.max(0, surplus) * 0.3))
  const planned = goal.monthly > 0 ? goal.monthly : needed ?? suggested
  const months = planned > 0 ? Math.ceil(remaining / planned) : Infinity
  const eta = new Date(today.getFullYear(), today.getMonth() + months, today.getDate())
  const status = !goal.deadline ? 'open' : monthsLeft === 0 ? 'overdue' : months <= monthsLeft ? 'on-track' : 'behind'
  return {
    done: false, remaining, pct, monthsLeft, needed, planned, suggested, months, eta: ymd(eta), status,
    shareOfSurplus: surplus > 0 ? planned / surplus : null, userPlanned: goal.monthly > 0
  }
}

/* ------------------------------------------------- 5. smart saving suggestions */
const DELIVERY = /swiggy|zomato|delivery|uber ?eats|blinkit|zepto|instamart|dunzo|eatsure/i
const CUT = { Food: 0.15, Shopping: 0.25, Entertainment: 0.25, Travel: 0.2, Transport: 0.12 }
const EFFORT = { Food: 'Medium', Shopping: 'Easy', Entertainment: 'Easy', Travel: 'Medium', Transport: 'Medium' }

export function recommendations(tx, { catBudgets = {}, goals = [], bills = [], decisions = {} } = {}, today = new Date()) {
  const c = ctxOf(tx, today)
  const base = baseline(tx, today)
  const use = c.completed.slice(-3)
  const items = []
  const typicalOf = cat => use.length ? avg(use.map(k => c.months[k].byCat[cat] || 0)) : (c.months[c.curKey].byCat[cat] || 0) / Math.max(c.frac, 0.25)

  const deliv = expenses(tx).filter(t => DELIVERY.test(t.title) && use.some(k => t.date.startsWith(k)))
  const delivMonthly = use.length ? sum(deliv, t => t.amount) / use.length : 0
  const foodTypical = typicalOf('Food')
  const delivOrders = use.length ? deliv.length / use.length : 0
  const delivMode = delivMonthly >= 600 && delivMonthly >= foodTypical * 0.4

  Object.keys(CUT).forEach(cat => {
    const typical = typicalOf(cat)
    if (typical < 600) return
    if (cat === 'Food' && delivMode) {
      const orders = Math.max(2, Math.round(delivOrders * 0.3))
      const avgOrder = delivMonthly / Math.max(1, delivOrders)
      const amount = round50(orders * avgOrder)
      items.push({ id: 'delivery', cat, amount, effort: 'Medium',
        title: `Cut food delivery by ${fmt(amount)}/month`,
        detail: `You order about ${Math.round(delivOrders)}× a month (avg ${fmt(avgOrder)}). Skipping ${orders} orders and cooking instead gets you there.` })
      return
    }
    let pct = CUT[cat]
    const now = c.months[c.curKey].byCat[cat] || 0
    let why = `You average ${fmt(typical)}/month on ${cat}; trimming ${Math.round(pct * 100)}% is realistic.`
    if (c.day >= 7 && now / c.frac > typical * 1.25) { pct += 0.1; why = `${cat} is running above your usual pace this month (${fmt(now)} so far). A ${Math.round(pct * 100)}% cut brings it back in line.` }
    const limit = catBudgets[cat]
    let amount = typical * pct
    if (limit && typical > limit) { amount = Math.min(typical - limit, typical * 0.4); why = `You typically spend ${fmt(typical)} on ${cat} against a limit of ${fmt(limit)}.` }
    amount = round50(amount)
    if (amount >= 200) items.push({ id: 'cat-' + cat, cat, amount, effort: EFFORT[cat], title: `Reduce ${cat} spending by ${fmt(amount)}/month`, detail: why })
  })

  detectSubscriptions(tx, today).subs.forEach(s => {
    const cancel = decisions[s.key] === 'cancel'
    const overlap = s.reasons.some(r => r.startsWith('Overlaps'))
    if (s.active && decisions[s.key] !== 'keep' && (cancel || overlap) && s.monthly >= 100) {
      items.push({ id: 'sub-' + s.key, cat: 'Subscriptions', amount: round50(Math.max(50, s.monthly)), effort: 'Easy',
        title: `${cancel ? 'Cancel' : 'Review'} ${s.name} (${fmt(s.monthly)}/month)`,
        detail: cancel ? 'You marked this to cancel.' : s.reasons.find(r => r.startsWith('Overlaps')) })
    }
  })

  items.sort((a, b) => b.amount - a.amount)
  const total = sum(items, i => i.amount)
  const surplus = base.income - base.expense
  const goalsNeeded = sum(goals.filter(g => g.deadline), g => goalPlan(g, surplus, today).needed || 0)
  const gap = Math.max(0, goalsNeeded - surplus)
  // A running plan: pick suggestions (largest first) until the goal gap is closed
  let acc = 0
  const plan = gap > 0 ? items.filter(i => (acc < gap ? ((acc += i.amount), true) : false)) : []
  return { items, total, surplus, goalsNeeded, gap, plan, closesGap: total >= gap, income: base.income, expense: base.expense }
}

/* ------------------------------------------------------ 6. financial health score */
const DEBT = /\b(emi|loan|credit card|cc bill|interest|repayment|mortgage|instal+ment)\b/i

export function healthScore(tx, { budget = 0, catBudgets = {}, bills = [] } = {}, today = new Date()) {
  if (!tx.length) return null
  const c = ctxOf(tx, today)
  const cur = c.months[c.curKey]
  const recent = [...c.completed.slice(-3).map(k => c.months[k])]
  if (cur.income > 0 || cur.expense > 0) recent.push(cur)
  const income = sum(recent, m => m.income), spend = sum(recent, m => m.expense)

  // 1. Saving habits — 20%+ savings rate is full marks
  const rate = income > 0 ? (income - spend) / income : null
  const saving = rate === null ? 0 : Math.round(clamp(rate / 0.2, 0, 1) * 25)
  const savingNote = rate === null ? 'Log your income so we can measure your savings rate.'
    : rate >= 0.2 ? `You save ${Math.round(rate * 100)}% of income — above the 20% target.`
      : rate >= 0 ? `You save ${Math.round(rate * 100)}% of income. Aim for 20% (${fmt(income / recent.length * 0.2)}/month).`
        : `You're spending ${Math.round(-rate * 100)}% more than you earn.`

  // 2. Budget management
  let budgetScore = 10, budgetNote = 'Set a monthly budget to unlock full marks here.'
  if (budget > 0) {
    const projected = forecast(tx, bills, today).thisMonth
    const ratio = projected / budget
    budgetScore = Math.round(clamp(1 - (ratio - 0.9) / 0.5, 0, 1) * 25)
    const over = Object.entries(catBudgets).filter(([cat, lim]) => (cur.byCat[cat] || 0) > lim)
    budgetScore = Math.max(0, budgetScore - over.length * 3)
    budgetNote = ratio <= 0.9 ? `On pace to use ${Math.round(ratio * 100)}% of your ${fmt(budget)} budget.`
      : `On pace to hit ${Math.round(ratio * 100)}% of your budget.` + (over.length ? ` Over limit: ${over.map(o => o[0]).join(', ')}.` : '')
  }

  // 3. Spending patterns — stability, discretionary share, unusual activity
  const an = anomalies(tx, today)
  const totals = c.completed.slice(-4).map(k => c.months[k].expense)
  const cv = totals.length >= 2 && avg(totals) ? sd(totals) / avg(totals) : 0
  const discShare = spend > 0 ? sum(recent, m => sum(DISCRETIONARY.map(k => m.byCat[k] || 0))) / spend : 0
  const penalty = an.items.reduce((s, i) => s + (i.severity === 'high' ? 5 : i.severity === 'medium' ? 3 : 1), 0)
  const pattern = Math.round(clamp(25 - Math.min(penalty, 10) - clamp((discShare - 0.35) / 0.3, 0, 1) * 8 - clamp((cv - 0.15) / 0.35, 0, 1) * 7, 0, 25))
  const patternNote = an.items.length
    ? `${an.items.length} unusual item${an.items.length > 1 ? 's' : ''} flagged; discretionary spending is ${Math.round(discShare * 100)}% of outgo.`
    : `Steady month-to-month spending; discretionary spending is ${Math.round(discShare * 100)}% of outgo.`

  // 4. Debt obligations — EMI/loan payments vs income (DTI)
  const debtTx = sum(expenses(tx).filter(t => DEBT.test(t.title) && recent.some(m => t.date.startsWith(m.key))), t => t.amount)
  const debtBills = sum(bills.filter(b => DEBT.test(b.name)), b => b.amount) * recent.length
  const covered = bills.some(b => DEBT.test(b.name) && billCovered(b, tx))
  const debt = debtTx + (covered ? 0 : debtBills)
  const dti = income > 0 ? debt / income : null
  let debtScore, debtNote
  if (!debt) { debtScore = 25; debtNote = 'No EMI or loan payments detected.' }
  else if (dti === null) { debtScore = 12; debtNote = 'Debt payments found, but no income logged to compare against.' }
  else {
    debtScore = dti <= 0.1 ? 25 : dti <= 0.2 ? 20 : dti <= 0.36 ? 12 : dti <= 0.5 ? 5 : 0
    debtNote = `Debt payments are ${Math.round(dti * 100)}% of income (healthy is under 20%, risky above 36%).`
  }

  const total = saving + budgetScore + pattern + debtScore
  const grade = total >= 80 ? 'Excellent' : total >= 65 ? 'Good' : total >= 50 ? 'Fair' : 'Needs attention'
  const parts = [
    { id: 'saving', label: 'Saving habits', score: saving, note: savingNote },
    { id: 'budget', label: 'Budget management', score: budgetScore, note: budgetNote },
    { id: 'pattern', label: 'Spending patterns', score: pattern, note: patternNote },
    { id: 'debt', label: 'Debt obligations', score: debtScore, note: debtNote }
  ]
  const weakest = [...parts].sort((a, b) => a.score - b.score)[0]
  return { total, grade, parts, weakest, months: recent.length }
}

/* --------------------------------------------------- 9. no-spend challenges */
export const CHALLENGE_MODES = {
  essentials: { label: 'Essentials only', hint: 'Rent, Bills and Health are allowed. Everything else breaks the day.' },
  strict: { label: 'Strict — zero spend', hint: 'Any expense at all breaks the day.' }
}
const counts = (mode, t) => t.type === 'expense' && (mode === 'strict' || !ESSENTIAL.includes(t.cat))

export function dailyDiscretionary(tx, today = new Date()) {
  const from = ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 60))
  const rows = expenses(tx).filter(t => t.date >= from && t.date < ymd(today) && !ESSENTIAL.includes(t.cat))
  if (!rows.length) return 0
  const span = Math.max(14, daysBetween(rows.map(t => t.date).sort()[0], ymd(today)))
  return sum(rows, t => t.amount) / span
}

export function challengeState(ch, tx, today = new Date(), dailyAvg = 0) {
  const t0 = ymd(today)
  const start = parseDate(ch.startDate)
  const days = []
  for (let i = 0; i < ch.days; i++) {
    const date = ymd(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
    if (date > t0) { days.push({ date, n: i + 1, status: 'upcoming', spent: 0 }); continue }
    const spent = sum(tx.filter(t => t.date === date && counts(ch.mode, t)), t => t.amount)
    days.push({ date, n: i + 1, spent, status: spent > 0 ? 'broken' : date === t0 ? 'today' : 'clean' })
  }
  const passed = days.filter(d => d.status !== 'upcoming')
  const ok = d => d.status === 'clean' || d.status === 'today'
  let streak = 0
  for (let i = passed.length - 1; i >= 0 && ok(passed[i]); i--) streak++
  let best = 0, run = 0
  passed.forEach(d => { run = ok(d) ? run + 1 : 0; best = Math.max(best, run) })
  const cleanDays = passed.filter(ok).length
  const slips = passed.filter(d => d.status === 'broken').length
  const finished = t0 > days[days.length - 1].date
  const perfect = finished && slips === 0
  const bonus = perfect ? (ch.days >= 30 ? 300 : ch.days >= 7 ? 75 : 25) : 0
  const points = cleanDays * 10 + Math.floor(best / 7) * 20 + bonus
  return {
    days, cleanDays, slips, streak, best, finished, perfect, points,
    status: finished ? (perfect ? 'perfect' : 'finished') : 'active',
    progress: cleanDays / ch.days, saved: Math.round(cleanDays * dailyAvg),
    daysLeft: days.filter(d => d.status === 'upcoming').length
  }
}

export function badges(states) {
  const best = Math.max(0, ...states.map(s => s.best))
  const done = states.filter(s => s.perfect)
  const saved = sum(states, s => s.saved)
  return [
    { id: 'first', icon: '🌱', name: 'First step', desc: 'Complete a clean day', earned: states.some(s => s.cleanDays > 0) },
    { id: 'streak3', icon: '🔥', name: 'On fire', desc: '3-day streak', earned: best >= 3 },
    { id: 'streak7', icon: '⚡', name: 'Week warrior', desc: '7-day streak', earned: best >= 7 },
    { id: 'perfect7', icon: '🏅', name: 'Perfect week', desc: 'Finish a 7-day challenge with no slips', earned: done.some(s => s.days.length === 7) },
    { id: 'streak14', icon: '🛡️', name: 'Iron will', desc: '14-day streak', earned: best >= 14 },
    { id: 'perfect30', icon: '👑', name: 'Monthly master', desc: 'Finish a 30-day challenge with no slips', earned: done.some(s => s.days.length >= 30) },
    { id: 'saver', icon: '💰', name: 'Saver', desc: 'Skip over ₹1,000 of spending', earned: saved >= 1000 }
  ]
}
