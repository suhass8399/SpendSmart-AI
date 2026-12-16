// Sample data so every AI feature can be tried instantly. Deterministic (seeded).
import { ymd } from '../lib/format'
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

export function buildDemo(today = new Date()) {
  const r = rng(42), pick = a => a[Math.floor(r() * a.length)], between = (a, b) => Math.round(a + r() * (b - a))
  const tx = [], t0 = ymd(today)
  let n = 0
  const add = (date, title, amount, type, cat) => { if (date <= t0) tx.push({ id: 'demo-' + ++n, title, amount, type, cat, date }) }
  for (let back = 4; back >= 0; back--) {
    const first = new Date(today.getFullYear(), today.getMonth() - back, 1)
    const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const D = d => ymd(new Date(first.getFullYear(), first.getMonth(), Math.min(d, dim)))
    const cur = back === 0
    add(D(1), 'Salary – Acme Corp', 65000, 'income', 'Salary')
    if (back === 3 || back === 1) add(D(18), 'Freelance project', 8000, 'income', 'Freelance')
    add(D(3), 'Rent', 18000, 'expense', 'Rent')
    add(D(7), 'HDFC Phone EMI', 3200, 'expense', 'Bills')
    add(D(8), 'Airtel Broadband', 999, 'expense', 'Bills')
    add(D(12), 'Electricity bill', between(1500, 2100), 'expense', 'Bills')
    add(D(5), 'Netflix', back >= 3 ? 499 : 649, 'expense', 'Entertainment')
    add(D(9), 'Spotify Premium', 119, 'expense', 'Entertainment')
    add(D(14), 'Hotstar', 299, 'expense', 'Entertainment')
    add(D(20), 'YouTube Premium', 129, 'expense', 'Entertainment')
    if (back >= 1) add(D(6), 'Cult.fit Membership', 1499, 'expense', 'Health')
    if (back === 3) add(D(22), 'Amazon Prime Annual', 1499, 'expense', 'Entertainment')
    if (back === 2) add(D(16), 'IRCTC Train Tickets', 4500, 'expense', 'Travel')
    add(D(10), 'BookMyShow – Movie', between(450, 900), 'expense', 'Entertainment')
    add(D(15), 'Apollo Pharmacy', between(300, 900), 'expense', 'Health')
    add(D(11), 'Petrol – HP', 1200, 'expense', 'Transport')
    for (let d = 1; d <= dim; d++) {
      if (r() < (cur ? 0.36 : 0.28)) add(D(d), pick(['Swiggy order', 'Zomato order']), between(220, 520), 'expense', 'Food')
      if (r() < 0.07) add(D(d), 'BigBasket Groceries', between(900, 1800), 'expense', 'Food')
      if (r() < 0.05) add(D(d), 'Dinner out', between(600, 1400), 'expense', 'Food')
      if (r() < 0.25) add(D(d), pick(['Uber ride', 'Ola ride', 'Namma Metro']), between(80, 350), 'expense', 'Transport')
      if (r() < 0.06) add(D(d), pick(['Amazon order', 'Myntra order', 'Decathlon']), between(500, 2500), 'expense', 'Shopping')
    }
    if (cur) add(D(9), 'Croma – Headphones', 7499, 'expense', 'Shopping')
  }
  tx.sort((a, b) => b.date.localeCompare(a.date))
  const deadline = ymd(new Date(today.getFullYear(), today.getMonth() + 8, today.getDate()))
  return {
    tx, budget: 45000,
    bills: [
      { id: 'demo-b1', name: 'Rent', amount: 18000, day: 3, cat: 'Rent' },
      { id: 'demo-b2', name: 'Airtel Broadband', amount: 999, day: 8, cat: 'Bills' },
      { id: 'demo-b3', name: 'Electricity bill', amount: 1800, day: 12, cat: 'Bills' }
    ],
    goals: [{ id: 'demo-g1', name: 'New laptop', kind: 'laptop', target: 80000, saved: 12000, deadline, monthly: 0, createdAt: t0 }]
  }
}
