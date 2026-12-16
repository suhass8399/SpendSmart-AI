export const CATS = {
  Salary: { color: '#34d399', income: true },
  Freelance: { color: '#2dd4bf', income: true },
  Rent: { color: '#8b5cf6' },
  Food: { color: '#fbbf24' },
  Transport: { color: '#60a5fa' },
  Shopping: { color: '#fb7185' },
  Bills: { color: '#a78bfa' },
  Entertainment: { color: '#f472b6' },
  Health: { color: '#4ade80' },
  Travel: { color: '#38bdf8' }
}

export const EXPENSE_CATS = Object.keys(CATS).filter(c => !CATS[c].income)
export const INCOME_CATS = Object.keys(CATS).filter(c => CATS[c].income)
