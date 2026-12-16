import { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, RotateCcw, MessageSquareText } from 'lucide-react'
import { useStore } from '../context/Store'
import { fmt } from '../lib/format'
import { adviseText } from '../lib/advisor'

const DEFAULT_PROMPTS = [
  'How much is safe to spend?',
  'What is my total balance?',
  'How much budget is left?',
  'Can I afford a ₹2,000 purchase?'
]

export function answerFinancialQuestion(query, store) {
  const smart = adviseText(query, store)
  if (smart) return smart
  const { stats, tx, budget, catBudgets, bills } = store
  const q = query.toLowerCase().trim()
  const isEmpty = tx.length === 0 && budget === 0 && bills.length === 0

  const numMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)/i)
  if ((q.includes('afford') || q.includes('buy') || q.includes('purchase') || q.includes('spend ')) && numMatch) {
    const amount = Number(numMatch[1].replace(/,/g, ''))
    if (Number.isFinite(amount) && amount > 0) {
      if (isEmpty) {
        return `Your Safe-to-Spend is currently ₹0 because no budget or transactions have been entered yet. Add your budget or income first to check if you can afford ${fmt(amount)}.`
      }
      if (amount <= stats.safe) {
        const left = stats.safe - amount
        const newDaily = stats.daysLeft > 0 ? left / stats.daysLeft : 0
        return `Yes — ${fmt(amount)} fits within your current Safe-to-Spend of ${fmt(stats.safe)}. After this purchase, you would have ${fmt(left)} left (${fmt(newDaily)}/day for the next ${stats.daysLeft} days).`
      } else {
        const shortBy = amount - stats.safe
        return `That would exceed your Safe-to-Spend of ${fmt(stats.safe)} by ${fmt(shortBy)}.`
      }
    }
  }

  if (q.includes('safe') || q.includes('daily') || q.includes('per day') || q.includes('allowance')) {
    if (isEmpty) {
      return 'Your Safe-to-Spend is ₹0 because there are no financial records or budget set yet.'
    }
    return `Your Safe-to-Spend is ${fmt(stats.safe)}, which is about ${fmt(stats.perDay)} per day for the next ${stats.daysLeft} days (after ${fmt(stats.expense)} spent and ${fmt(stats.billsTotal)} in upcoming bills).`
  }

  if (q.includes('balance') || q.includes('net') || q.includes('total')) {
    return tx.length === 0
      ? 'Your total balance is ₹0 because no transactions have been added yet.'
      : `Your total balance across all transactions is ${fmt(stats.balance)} (${fmt(stats.income)} income and ${fmt(stats.expense)} expenses this month).`
  }

  if (q.includes('income') || q.includes('earn') || q.includes('salary')) {
    return stats.income === 0
      ? 'Your income this month is ₹0. Add an income transaction to record earnings.'
      : `Your recorded income for this month is ${fmt(stats.income)}.`
  }

  if (q.includes('budget')) {
    if (budget <= 0) {
      return 'Your monthly budget is currently ₹0. Set your budget in Budget Manager or on the Dashboard.'
    }
    const pct = Math.round((stats.expense / budget) * 100)
    const cats = Object.keys(catBudgets)
    const extra = cats.length > 0 ? ` Category budgets set for: ${cats.join(', ')}.` : ''
    return `Your monthly budget is ${fmt(budget)}, with ${fmt(stats.remaining)} left (${pct}% of budget used).${extra}`
  }

  if (q.includes('category') || q.includes('most') || q.includes('highest') || q.includes('top') || q.includes('where')) {
    const entries = Object.entries(stats.byCat).sort((a, b) => b[1] - a[1])
    if (entries.length === 0) {
      return 'No expenses have been recorded this month yet.'
    }
    const topStr = entries.slice(0, 4).map(([k, v]) => `${k} (${fmt(v)})`).join(', ')
    return `Top spending categories this month: ${topStr}.`
  }

  if (q.includes('spend') || q.includes('expense') || q.includes('spent') || q.includes('expenditure')) {
    return stats.expense === 0
      ? 'Your expenditure this month is ₹0.'
      : `Your expenditure this month is ${fmt(stats.expense)} across ${tx.filter(t => t.type === 'expense').length} expense transaction(s).`
  }

  if (q.includes('bill') || q.includes('due') || q.includes('rent')) {
    return bills.length === 0
      ? 'No recurring bills are configured (₹0 due).'
      : `You have ${bills.length} recurring bill(s), with ${fmt(stats.billsTotal)} due later this month.`
  }

  if (isEmpty) {
    return 'Everything is currently at ₹0 with no transactions or budget entered. Add a budget or transaction, then ask any question about your numbers.'
  }

  return `Current summary — Balance: ${fmt(stats.balance)} · Income: ${fmt(stats.income)} · Expenditure: ${fmt(stats.expense)} · Budget left: ${fmt(stats.remaining)} · Safe to spend: ${fmt(stats.safe)}.`
}

export default function InlineAssistant({ title = 'Ask SpendSmart AI', subtitle = 'Ask questions about your live budget, transactions, or Safe-to-Spend.', prompts = DEFAULT_PROMPTS }) {
  const store = useStore()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 'init',
      role: 'bot',
      text: 'Ask me any question about your balance, transactions, budget, or Safe-to-Spend allowance.'
    }
  ])
  const listRef = useRef(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const ask = q => {
    const trimmed = q.trim()
    if (!trimmed) return
    const reply = answerFinancialQuestion(trimmed, store)
    setMessages(prev => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', text: trimmed },
      { id: crypto.randomUUID(), role: 'bot', text: reply }
    ])
    setInput('')
  }

  const onSubmit = e => {
    e.preventDefault()
    ask(input)
  }

  const resetChat = () => {
    setMessages([
      {
        id: 'init-' + Date.now(),
        role: 'bot',
        text: 'Conversation cleared. What would you like to check?'
      }
    ])
  }

  return (
    <section className="card border-iris/30 bg-gradient-to-b from-iris/10 via-ink-900/90 to-ink-900/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-iris/20 text-iris">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetChat}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-ink-700 hover:text-white"
        >
          <RotateCcw size={13} />
          Clear chat
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {prompts.map(p => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            className="rounded-full border border-line bg-ink-800/90 px-3 py-1 text-xs text-slate-300 transition hover:border-iris hover:text-white"
          >
            {p}
          </button>
        ))}
      </div>

      <div ref={listRef} className="max-h-56 space-y-2.5 overflow-y-auto rounded-xl border border-line/80 bg-ink-950/60 p-3.5 text-sm">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 leading-relaxed ${
                m.role === 'user'
                  ? 'bg-iris text-white rounded-br-sm'
                  : 'border border-line bg-ink-800 text-slate-200 rounded-bl-sm'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <MessageSquareText size={16} className="pointer-events-none absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type your question (e.g., How much is safe to spend?)"
            className="field pl-9"
          />
        </div>
        <button type="submit" className="btn-primary shrink-0">
          <Send size={16} />
          Ask
        </button>
      </form>
    </section>
  )
}
