// Personal AI Financial Advisor: understands a question, reasons over the user's
// income, expenses, savings, bills and goals, and answers with numbers.
// Runs fully in the browser; returns null when it has nothing smarter than the basic bot.
import { fmt } from './format'
import {
  baseline, forecast, anomalies, detectSubscriptions, goalPlan, recommendations,
  healthScore, simulateSaving, challengeState, dailyDiscretionary, emi, monthName
} from './finance'

const WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 }

export function parseQuery(q) {
  const s = q.toLowerCase().replace(/,(?=\d{3})/g, '')
  let amount = null, months = null
  for (const m of s.matchAll(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?|\ba\b|\bone\b|\btwo\b|\bthree\b|\bfour\b|\bfive\b|\bsix\b|\bseven\b|\beight\b|\bnine\b|\bten\b|\btwelve\b)\s*(k\b|thousand|lakhs?|lacs?|crore|cr\b)?\s*(years?|yrs?|months?|weeks?|days?)?\b/g)) {
    const raw = m[1]
    let v = WORDS[raw] ?? parseFloat(raw)
    if (!Number.isFinite(v)) continue
    if (m[3]) {
      if (months === null && /year|yr/.test(m[3])) months = v * 12
      else if (months === null && /month/.test(m[3])) months = v
      continue
    }
    if (WORDS[raw]) continue // "a"/"one" alone isn't an amount
    const mult = m[2] ? (/^k|thousand/.test(m[2]) ? 1e3 : /lakh|lac/.test(m[2]) ? 1e5 : 1e7) : 1
    if (amount === null && v * mult >= 1) amount = v * mult
  }
  return { amount, months, nextMonth: /next month|upcoming month|following month/.test(s) }
}

const has = (q, re) => re.test(q)
const cap = (n, max = 3) => (n > max ? max : n)

function snapshot(store, today = new Date()) {
  const { tx, bills, goals, catBudgets, stats } = store
  const base = baseline(tx, today)
  const f = forecast(tx, bills, today)
  const surplus = base.income - base.expense
  const planned = goals.reduce((s, g) => { const p = goalPlan(g, surplus, today); return s + (p.done || !(g.deadline || g.monthly > 0) ? 0 : p.planned || 0) }, 0)
  return { base, f, surplus, planned, catBudgets, stats, today }
}

function afford(amount, nextMonth, store) {
  const s = snapshot(store)
  const { stats } = store
  const buffer = Math.max(0, stats.balance - s.f.total) // savings beyond one month of expenses
  let free, label, facts
  if (nextMonth) {
    if (s.base.income <= 0) return { text: 'I need at least one income entry (like your salary) to judge next month. Add it in Transactions and ask again.', verdict: 'info' }
    free = s.base.income - s.f.total - s.planned
    label = 'next month'
    facts = [
      ['Expected income', fmt(s.base.income)],
      ['Predicted expenses', fmt(s.f.total)],
      ...(s.planned ? [['Goal contributions', fmt(s.planned)]] : []),
      ['Free cash', fmt(free)]
    ]
  } else {
    free = stats.safe
    label = 'this month'
    facts = [['Safe to spend now', fmt(stats.safe)], ['Spent so far', fmt(stats.expense)], ['Bills still due', fmt(stats.billsTotal)]]
  }
  facts.push(['Savings cushion above 1 month of expenses', fmt(buffer)])
  let verdict, headline
  if (free > 0 && amount <= free * 0.5) { verdict = 'yes'; headline = `Yes — you can comfortably afford ${fmt(amount)} ${label}.` }
  else if (amount <= free) { verdict = 'tight'; headline = `You can afford ${fmt(amount)} ${label}, but it's tight — it uses ${Math.round((amount / free) * 100)}% of your free cash.` }
  else if (amount <= Math.max(0, free) + buffer) { verdict = 'tight'; headline = `Only by dipping into savings: ${fmt(amount)} is more than your free cash ${label} (${fmt(Math.max(0, free))}), so about ${fmt(amount - Math.max(0, free))} would come from your savings cushion.` }
  else { verdict = 'no'; headline = `Not comfortably. ${fmt(amount)} is ${fmt(amount - Math.max(0, free) - buffer)} more than your free cash and savings cushion ${label}.` }
  facts.push(['After the purchase', fmt(free - amount)])
  let advice = ''
  if (verdict === 'no' || verdict === 'tight') {
    const capacity = Math.max(500, (s.surplus > 0 ? s.surplus : Math.max(0, free)) * 0.7)
    const m = verdict === 'no' ? Math.max(2, Math.ceil(amount / capacity)) : 2
    const per = Math.ceil(amount / m / 100) * 100
    const e = Math.round(emi(amount, 14, 6))
    const rec = recommendations(store.tx, { catBudgets: store.catBudgets, goals: store.goals, bills: store.bills, decisions: store.subDecisions || {} })
    advice = `Options: ${verdict === 'no' ? 'wait and save' : 'split it by saving'} ${fmt(per)}/month for ${m} months and buy it debt-free` +
      (rec.items[0] ? ` (${rec.items[0].title.charAt(0).toLowerCase() + rec.items[0].title.slice(1)} to get there sooner)` : '') +
      `; or take a 6-month EMI (~${fmt(e)}/month at 14%), which costs about ${fmt(e * 6 - amount)} extra.`
  }
  return { text: headline + (advice ? '\n' + advice : ''), verdict, facts }
}

export function advise(query, store, today = new Date()) {
  const q = query.toLowerCase()
  const p = parseQuery(query)
  const { tx } = store
  const NEED = { text: 'I don’t have enough data to answer that yet. Add some transactions (or load the sample data from the AI pages) and ask again.', verdict: 'info' }

  // Simulation: "what if I save ₹2,000 every month for a year"
  if (p.amount && has(q, /\b(save|saving|invest|deposit)\b/) && has(q, /every month|per month|monthly|a month|each month|\/month|\/mo/)) {
    const months = p.months || 12
    const sim = simulateSaving({ monthly: p.amount, months })
    const sim6 = simulateSaving({ monthly: p.amount, months, rate: 6 })
    const s = snapshot(store, today)
    const feas = s.base.income ? (p.amount <= s.surplus ? `That fits your average monthly surplus of ${fmt(s.surplus)}.` : `That's ${fmt(p.amount - Math.max(0, s.surplus))} more than your average monthly surplus (${fmt(s.surplus)}), so you'd need to cut spending to sustain it.`) : ''
    return { text: `Saving ${fmt(p.amount)} every month for ${months} months puts ${fmt(sim.final)} in your pocket. In a 6% savings/FD account it grows to about ${fmt(sim6.final)} (+${fmt(sim6.interest)} interest). ${feas}`.trim(), verdict: 'info' }
  }

  if (p.amount && has(q, /afford|can i (buy|get|take)|should i (buy|get)|purchase|buy a|buy an|buy the/)) {
    if (!tx.length) return NEED
    return afford(p.amount, p.nextMonth, store)
  }

  if (has(q, /next month|predict|forecast|expected expense|will i spend|projection/)) {
    if (!tx.length) return NEED
    const f = forecast(tx, store.bills, today)
    const top = f.byCat.slice(0, 3).map(r => `${r.cat} ${fmt(r.predicted)}`).join(', ')
    return { text: `Your expected expenses for ${monthName(f.nextKey, { month: 'long' })} are about ${fmt(f.total)} (likely range ${fmt(f.low)}–${fmt(f.high)}, ${f.confidence.toLowerCase()} confidence from ${f.n || 'no'} month${f.n === 1 ? '' : 's'} of history). Biggest drivers: ${top}.`, verdict: 'info' }
  }

  if (has(q, /unusual|abnormal|spike|increase|more than usual|overspend|alert|suspicious|compared to last month/)) {
    if (!tx.length) return NEED
    const a = anomalies(tx, today)
    if (a.needsHistory) return { text: 'I need a previous month of transactions to compare against. Keep logging and I’ll flag anything unusual.', verdict: 'info' }
    return a.items.length
      ? { text: `I found ${a.items.length} unusual thing${a.items.length > 1 ? 's' : ''}:\n` + a.items.slice(0, 4).map(i => '• ' + i.title).join('\n'), verdict: 'tight' }
      : { text: 'Nothing unusual — your spending this month looks in line with last month.', verdict: 'yes' }
  }

  if (has(q, /subscription|recurring|forgotten|leak|netflix|spotify/)) {
    if (!tx.length) return NEED
    const d = detectSubscriptions(tx, today)
    if (!d.subs.length) return { text: 'I don’t see any recurring subscription payments yet.', verdict: 'info' }
    const flagged = d.subs.filter(s => s.active && s.reasons.length)
    return { text: `You spent ${fmt(d.thisMonth)} on subscriptions this month; your active ones cost ${fmt(d.monthly)}/month (${fmt(d.yearly)}/year).` + (flagged.length ? `\nWorth reviewing: ${flagged.slice(0, 3).map(s => `${s.name} (${s.reasons[0]})`).join('; ')}.` : ''), verdict: 'info' }
  }

  if (has(q, /\bgoals?\b|laptop|bike|target|save for|how long|when can i/) && !has(q, /afford/)) {
    if (!store.goals.length) return { text: 'You haven’t set a goal yet. Open Goals, name what you want (laptop, bike, phone…) and I’ll work out the monthly saving and the finish date.', verdict: 'info' }
    const s = snapshot(store, today)
    return { text: store.goals.map(g => {
      const pl = goalPlan(g, s.surplus, today)
      return pl.done ? `• ${g.name}: fully funded 🎉` : `• ${g.name}: ${fmt(pl.remaining)} to go — save ${fmt(pl.planned)}/month to finish around ${monthName(pl.eta.slice(0, 7), { month: 'long', year: 'numeric' })}${pl.status === 'behind' ? ' (that misses your deadline)' : ''}.`
    }).join('\n'), verdict: 'info' }
  }

  if (has(q, /health|score|how am i doing|how healthy/)) {
    const h = healthScore(tx, { budget: store.budget, catBudgets: store.catBudgets, bills: store.bills }, today)
    if (!h) return NEED
    return { text: `Your financial health score is ${h.total}/100 (${h.grade}). Weakest area: ${h.weakest.label} (${h.weakest.score}/25) — ${h.weakest.note}`, verdict: h.total >= 65 ? 'yes' : h.total >= 50 ? 'tight' : 'no' }
  }

  if (has(q, /reduce|cut|save more|where can i save|saving tips|recommend|tips|improve|trim|advice/)) {
    if (!tx.length) return NEED
    const r = recommendations(tx, { catBudgets: store.catBudgets, goals: store.goals, bills: store.bills, decisions: store.subDecisions || {} }, today)
    if (!r.items.length) return { text: 'Your spending already looks lean — I don’t see an easy cut right now.', verdict: 'yes' }
    return { text: `I found ${fmt(r.total)}/month of realistic savings:\n` + r.items.slice(0, 4).map(i => `• ${i.title}`).join('\n') + (r.gap > 0 ? `\nYour goals need ${fmt(r.gap)}/month more than you have spare — the first ${r.plan.length} above would close that gap.` : ''), verdict: 'info' }
  }

  if (has(q, /challenge|no.?spend|streak/)) {
    const act = (store.challenges || []).map(ch => ({ ch, st: challengeState(ch, tx, today, dailyDiscretionary(tx, today)) })).find(x => x.st.status === 'active')
    return act
      ? { text: `Your ${act.ch.days}-day challenge is ${Math.round(act.st.progress * 100)}% done: streak ${act.st.streak} day${act.st.streak === 1 ? '' : 's'}, ${act.st.slips} slip${act.st.slips === 1 ? '' : 's'}, about ${fmt(act.st.saved)} not spent so far.`, verdict: 'info' }
      : { text: 'You have no active challenge. Start a 7-day no-spend challenge from the Challenges page — most people save ₹1,000+ in a week.', verdict: 'info' }
  }

  return null
}

/** Plain-text version for the small chat widgets. */
export function adviseText(query, store) {
  const r = advise(query, store)
  if (!r) return null
  return r.text + (r.facts ? '\n' + r.facts.map(([k, v]) => `• ${k}: ${v}`).join('\n') : '')
}
