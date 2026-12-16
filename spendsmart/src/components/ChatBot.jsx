import { useEffect, useRef, useState } from 'react'
import { MessageSquareText, X, Send, Sparkles, RotateCcw } from 'lucide-react'
import { useStore } from '../context/Store'
import { fmt } from '../lib/format'
import { adviseText } from '../lib/advisor'

const SUGGESTIONS = [
  'How much is safe to spend?',
  'What is my total balance?',
  'Where did I spend the most?',
  'Can I afford a ₹15,000 phone next month?',
  'What will I spend next month?'
]

function generateReply(query, store) {
  const smart = adviseText(query, store)
  if (smart) return smart
  const { stats, tx, budget, catBudgets, bills } = store
  const q = query.toLowerCase().trim()
  const isEmpty = tx.length === 0 && budget === 0 && bills.length === 0

  // Check affordability / purchase simulation e.g. "can i afford 5000" or "buy something for ₹2,500"
  const numMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)/i)
  if ((q.includes('afford') || q.includes('buy') || q.includes('purchase') || q.includes('spend ')) && numMatch) {
    const amount = Number(numMatch[1].replace(/,/g, ''))
    if (Number.isFinite(amount) && amount > 0) {
      if (isEmpty) {
        return `Your Safe-to-Spend is currently ₹0 because you haven't added a budget or any income/transactions yet. Set a monthly budget or log your income first to check if you can afford ${fmt(amount)}.`
      }
      if (amount <= stats.safe) {
        const left = stats.safe - amount
        const newDaily = stats.daysLeft > 0 ? left / stats.daysLeft : 0
        return `Yes — ${fmt(amount)} fits within your current Safe-to-Spend of ${fmt(stats.safe)}. After this purchase, you would still have ${fmt(left)} left (${fmt(newDaily)}/day for the next ${stats.daysLeft} days).`
      } else {
        const shortBy = amount - stats.safe
        return `That would exceed your Safe-to-Spend of ${fmt(stats.safe)} by ${fmt(shortBy)}. Consider waiting until next month or adjusting your budget.`
      }
    }
  }

  if (q.includes('safe') || q.includes('daily') || q.includes('per day') || q.includes('allowance')) {
    if (isEmpty) {
      return 'Your Safe-to-Spend is ₹0 because no budget, income, or transactions have been entered yet.'
    }
    return `Your Safe-to-Spend for this month is ${fmt(stats.safe)}. That works out to about ${fmt(stats.perDay)} per day across the remaining ${stats.daysLeft} days (after accounting for ${fmt(stats.expense)} spent and ${fmt(stats.billsTotal)} in upcoming bills).`
  }

  if (q.includes('balance') || q.includes('net') || q.includes('total money')) {
    return tx.length === 0
      ? 'Your total balance is ₹0 since no income or expense transactions have been recorded yet.'
      : `Your current total balance across all recorded transactions is ${fmt(stats.balance)} (${fmt(stats.income)} income and ${fmt(stats.expense)} expenses this month).`
  }

  if (q.includes('income') || q.includes('earn') || q.includes('salary')) {
    return stats.income === 0
      ? 'You have ₹0 in recorded income this month. Click "Add transaction" and choose Income to log earnings.'
      : `Your recorded income for this month is ${fmt(stats.income)}.`
  }

  if (q.includes('budget')) {
    if (budget <= 0) {
      return 'You have not set a monthly budget yet (currently ₹0). You can set one on the Dashboard or in Budget Manager.'
    }
    const pct = Math.round((stats.expense / budget) * 100)
    const catKeys = Object.keys(catBudgets)
    const catNote = catKeys.length > 0 ? ` You also have category limits set for ${catKeys.join(', ')}.` : ''
    return `Your monthly budget is ${fmt(budget)}. You have spent ${fmt(stats.expense)} (${pct}%), leaving ${fmt(stats.remaining)}.${catNote}`
  }

  if (q.includes('category') || q.includes('most') || q.includes('highest') || q.includes('top') || q.includes('where')) {
    const entries = Object.entries(stats.byCat).sort((a, b) => b[1] - a[1])
    if (entries.length === 0) {
      return 'No expenses have been recorded this month yet, so there is no top spending category.'
    }
    const [topName, topVal] = entries[0]
    const breakdown = entries
      .slice(0, 3)
      .map(([k, v]) => `${k} (${fmt(v)})`)
      .join(', ')
    return `Your highest spending category this month is ${topName} at ${fmt(topVal)}. Top categories: ${breakdown}.`
  }

  if (q.includes('spend') || q.includes('expense') || q.includes('spent') || q.includes('expenditure')) {
    return stats.expense === 0
      ? 'Your expenditure this month is ₹0. No expense transactions have been added yet.'
      : `You have spent ${fmt(stats.expense)} across ${tx.filter(t => t.type === 'expense').length} recorded expense(s) this month.`
  }

  if (q.includes('bill') || q.includes('due') || q.includes('rent')) {
    if (bills.length === 0) {
      return 'You have no recurring bills set up (₹0 due). You can add upcoming bills in Budget Manager.'
    }
    return `You have ${bills.length} recurring bill(s) configured, with ${fmt(stats.billsTotal)} still due later this month.`
  }

  if (q.includes('save') || q.includes('saving')) {
    if (stats.income <= 0) {
      return 'Log your monthly income and expenses first so I can calculate your savings rate.'
    }
    const saved = stats.income - stats.expense
    const rate = Math.round((saved / stats.income) * 100)
    return `This month you have saved ${fmt(saved)} out of ${fmt(stats.income)} income — a ${rate}% savings rate.`
  }

  if (q.includes('reset') || q.includes('clear') || q.includes('zero')) {
    return 'You can reset all data back to ₹0 anytime using the "Reset to ₹0" button at the top of the Dashboard or "Reset all data" in the left sidebar.'
  }

  if (isEmpty) {
    return 'Right now your dashboard is at ₹0 with no transactions or budget set. Add your budget in Budget Manager or log a transaction, then ask me about your balance, spending, or Safe-to-Spend!'
  }

  return `Here is your live summary for this month: Balance ${fmt(stats.balance)}, Income ${fmt(stats.income)}, Expenditure ${fmt(stats.expense)}, Budget left ${fmt(stats.remaining)}, and Safe-to-Spend ${fmt(stats.safe)}. Ask me about any category, bill, or a planned purchase!`
}

export default function ChatBot() {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Hi! I am your SpendSmart AI assistant. Ask me anything about your balance, budget, spending categories, or whether you can afford a purchase.'
    }
  ])
  const bottomRef = useRef(null)

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open])

  const sendQuestion = text => {
    const trimmed = text.trim()
    if (!trimmed) return
    const userMsg = { id: crypto.randomUUID(), role: 'user', text: trimmed }
    const replyText = generateReply(trimmed, store)
    const botMsg = { id: crypto.randomUUID(), role: 'bot', text: replyText }
    setMessages(prev => [...prev, userMsg, botMsg])
    setInput('')
  }

  const handleSubmit = e => {
    e.preventDefault()
    sendQuestion(input)
  }

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome-' + Date.now(),
        role: 'bot',
        text: 'Chat cleared. Ask me anything about your current finances!'
      }
    ])
  }

  return (
    <>
      {/* Floating Chat Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-iris to-mint px-4 py-3 text-sm font-bold text-ink-950 shadow-lg shadow-iris/25 transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-mint"
      >
        {open ? <X size={18} /> : <MessageSquareText size={18} />}
        <span>{open ? 'Close AI' : 'Ask AI'}</span>
      </button>

      {/* Chat Drawer / Panel */}
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[480px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-line bg-ink-900 shadow-2xl animate-pop">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line bg-ink-800/90 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-iris/20 text-iris">
                <Sparkles size={16} />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-white">SpendSmart AI</p>
                <p className="text-[11px] text-slate-400">Answers from your live data</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                title="Clear chat"
                aria-label="Clear chat"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-ink-700 hover:text-white"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-ink-700 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-iris text-white rounded-br-sm'
                      : 'border border-line bg-ink-800 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Quick Question Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-line/60 bg-ink-950/50 px-3 py-2">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => sendQuestion(s)}
                className="shrink-0 rounded-full border border-line bg-ink-800 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-iris hover:text-white"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-line bg-ink-900 p-3">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a financial question..."
              className="field !py-2 !px-3 text-sm"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="btn-primary !px-3 !py-2 shrink-0"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
