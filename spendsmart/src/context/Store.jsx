import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { buildDemo } from '../data/demo'
import { ymd } from '../lib/format'

const mkey = d => ymd(d).slice(0, 7)
const GOALS_KEY = 'spendsmart_goals_v1'
const CHALLENGES_KEY = 'spendsmart_challenges_v1'
const SUBS_KEY = 'spendsmart_sub_decisions_v1'

function usePersisted(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); if (s) return JSON.parse(s) } catch {}
    return init
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch {} }, [key, v])
  return [v, setV]
}

const Ctx = createContext()
export const useStore = () => useContext(Ctx)

const TX_KEY = 'spendsmart_transactions_v3'
const BUDGET_KEY = 'spendsmart_budget_v3'
const CAT_BUDGETS_KEY = 'spendsmart_cat_budgets_v3'
const BILLS_KEY = 'spendsmart_bills_v3'

export function StoreProvider({ children }) {
  const [tx, setTx] = useState(() => {
    try {
      [
        'ss_tx',
        'spendsmart_transactions',
        'spendsmart_transactions_v2',
        'spendsmart_tx',
        'transactions'
      ].forEach(k => {
        if (localStorage.getItem(k) !== null) localStorage.removeItem(k)
      })
      const saved = localStorage.getItem(TX_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return Array.isArray(parsed) ? parsed : []
      }
    } catch {}
    return []
  })

  const [budget, setBudgetState] = useState(() => {
    try {
      ['ss_budget', 'spendsmart_budget', 'spendsmart_budget_v2', 'budget'].forEach(k => {
        if (localStorage.getItem(k) !== null) localStorage.removeItem(k)
      })
      const saved = localStorage.getItem(BUDGET_KEY)
      if (saved !== null) {
        const num = Number(saved)
        return Number.isFinite(num) && num >= 0 ? num : 0
      }
    } catch {}
    return 0
  })

  const [catBudgets, setCatBudgets] = useState(() => {
    try {
      const saved = localStorage.getItem(CAT_BUDGETS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return parsed && typeof parsed === 'object' ? parsed : {}
      }
    } catch {}
    return {}
  })

  const [bills, setBills] = useState(() => {
    try {
      const saved = localStorage.getItem(BILLS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return Array.isArray(parsed) ? parsed : []
      }
    } catch {}
    return []
  })

  const [goals, setGoals] = usePersisted(GOALS_KEY, [])
  const [challenges, setChallenges] = usePersisted(CHALLENGES_KEY, [])
  const [subDecisions, setSubDecisions] = usePersisted(SUBS_KEY, {})

  useEffect(() => {
    try {
      localStorage.setItem(TX_KEY, JSON.stringify(tx))
    } catch {}
  }, [tx])

  useEffect(() => {
    try {
      localStorage.setItem(BUDGET_KEY, String(budget))
    } catch {}
  }, [budget])

  useEffect(() => {
    try {
      localStorage.setItem(CAT_BUDGETS_KEY, JSON.stringify(catBudgets))
    } catch {}
  }, [catBudgets])

  useEffect(() => {
    try {
      localStorage.setItem(BILLS_KEY, JSON.stringify(bills))
    } catch {}
  }, [bills])

  const setBudget = val => {
    const num = Math.max(0, Number(val) || 0)
    setBudgetState(num)
  }

  const setCatBudget = (cat, val) => {
    const num = Math.max(0, Number(val) || 0)
    setCatBudgets(prev => {
      const next = { ...prev }
      if (num <= 0) delete next[cat]
      else next[cat] = num
      return next
    })
  }

  const addBill = b =>
    setBills(prev => [...prev, { ...b, id: crypto.randomUUID() }].sort((a, b) => a.day - b.day))

  const removeBill = id => setBills(prev => prev.filter(x => x.id !== id))

  const add = t =>
    setTx(p => [{ ...t, id: crypto.randomUUID() }, ...p].sort((a, b) => b.date.localeCompare(a.date)))

  const update = t =>
    setTx(p => p.map(x => (x.id === t.id ? t : x)).sort((a, b) => b.date.localeCompare(a.date)))

  const remove = id => setTx(p => p.filter(x => x.id !== id))

  const resetAll = () => {
    setTx([])
    setBudgetState(0)
    setCatBudgets({})
    setBills([])
    setGoals([])
    setChallenges([])
    setSubDecisions({})
    try {
      localStorage.clear()
      localStorage.setItem(TX_KEY, JSON.stringify([]))
      localStorage.setItem(BUDGET_KEY, '0')
      localStorage.setItem(CAT_BUDGETS_KEY, JSON.stringify({}))
      localStorage.setItem(BILLS_KEY, JSON.stringify([]))
      localStorage.setItem(GOALS_KEY, JSON.stringify([]))
      localStorage.setItem(CHALLENGES_KEY, JSON.stringify([]))
      localStorage.setItem(SUBS_KEY, JSON.stringify({}))
    } catch {}
  }

  const addGoal = g => setGoals(p => [...p, { saved: 0, monthly: 0, deadline: '', ...g, id: crypto.randomUUID(), createdAt: ymd() }])
  const updateGoal = (id, patch) => setGoals(p => p.map(g => (g.id === id ? { ...g, ...patch } : g)))
  const removeGoal = id => setGoals(p => p.filter(g => g.id !== id))
  const contributeGoal = (id, amt) => setGoals(p => p.map(g => (g.id === id ? { ...g, saved: Math.max(0, (g.saved || 0) + amt) } : g)))
  const startChallenge = (days, mode) => setChallenges(p => [{ id: crypto.randomUUID(), days, mode, startDate: ymd() }, ...p])
  const removeChallenge = id => setChallenges(p => p.filter(c => c.id !== id))
  const setSubDecision = (key, val) => setSubDecisions(p => { const n = { ...p }; if (val) n[key] = val; else delete n[key]; return n })
  const loadDemo = () => {
    const d = buildDemo()
    setTx(d.tx)
    setBudgetState(b => b || d.budget)
    setBills(b => (b.length ? b : d.bills))
    setGoals(g => (g.length ? g : d.goals))
  }

  const stats = useMemo(() => {
    const now = new Date()
    const ym = mkey(now)
    const prev = mkey(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    const sum = (a, t) => a.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0)

    const cur = tx.filter(x => x.date.startsWith(ym))
    const last = tx.filter(x => x.date.startsWith(prev))

    const income = sum(cur, 'income')
    const expense = sum(cur, 'expense')
    const balance = sum(tx, 'income') - sum(tx, 'expense')

    const today = now.getDate()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const daysLeft = daysInMonth - today + 1

    const upcoming = bills.filter(b => b.day >= today).sort((a, b) => a.day - b.day)
    const billsTotal = upcoming.reduce((s, b) => s + b.amount, 0)

    const hasRecords = tx.length > 0 || budget > 0 || bills.length > 0
    const remaining = budget > 0 ? budget - expense : 0
    const basePool = budget > 0 ? budget - expense : income - expense
    const safe = tx.length === 0 && budget === 0 ? 0 : Math.max(0, basePool - billsTotal)

    const byCat = {}
    cur.filter(x => x.type === 'expense').forEach(x => {
      byCat[x.cat] = (byCat[x.cat] || 0) + x.amount
    })

    const prevCat = {}
    last.filter(x => x.type === 'expense').forEach(x => {
      prevCat[x.cat] = (prevCat[x.cat] || 0) + x.amount
    })

    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      const k = mkey(d)
      const m = tx.filter(x => x.date.startsWith(k))
      return {
        month: d.toLocaleString('en', { month: 'short' }),
        income: sum(m, 'income'),
        expense: sum(m, 'expense')
      }
    })

    let run = 0
    const daily = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1
      if (day <= today) {
        run += cur
          .filter(x => x.type === 'expense' && +x.date.slice(8) === day)
          .reduce((s, x) => s + x.amount, 0)
      }
      return {
        day,
        spent: day <= today && tx.length > 0 ? run : null,
        pace: budget > 0 ? Math.round((budget / daysInMonth) * day) : 0
      }
    })

    return {
      hasRecords,
      income,
      expense,
      balance,
      remaining,
      safe,
      perDay: daysLeft > 0 ? safe / daysLeft : 0,
      daysLeft,
      upcoming,
      billsTotal,
      byCat,
      prevCat,
      months,
      daily,
      budget
    }
  }, [tx, budget, bills])

  return (
    <Ctx.Provider
      value={{
        tx,
        budget,
        setBudget,
        catBudgets,
        setCatBudget,
        bills,
        addBill,
        removeBill,
        add,
        update,
        remove,
        resetAll,
        goals, addGoal, updateGoal, removeGoal, contributeGoal,
        challenges, startChallenge, removeChallenge,
        subDecisions, setSubDecision,
        loadDemo,
        stats
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
