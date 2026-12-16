export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export const lastMonths = (n = 6) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (n - 1 - i)); return monthKey(d) })
export const monthLabel = k => new Date(k + '-01T00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
export function spendFor(tx, key) {
  const byCat = {}; let expense = 0
  tx.filter(t => t.type === 'expense' && t.date.startsWith(key)).forEach(t => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; expense += t.amount })
  return { byCat, expense }
}
export function pickBudget(budgets, key, fallback) {
  if (budgets[key]) return { ...budgets[key], key, saved: true }
  const prior = Object.keys(budgets).filter(k => k < key).sort().pop()
  if (prior) return { ...budgets[prior], key, saved: false }
  return { total: fallback, limits: {}, key, saved: false }
}
