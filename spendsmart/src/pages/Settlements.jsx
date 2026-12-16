
import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  HandCoins,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  Trash2,
  Wallet,
  X
} from 'lucide-react'

const STORAGE_KEY = 'spendsmart_settlements_v1'

export default function Settlements() {
  const [records, setRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
    } catch {
      return []
    }
  })

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [direction, setDirection] = useState('owe')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  }, [records])

  const totals = useMemo(() => {
    const pending = records.filter(x => x.status === 'pending')
    const completed = records.filter(x => x.status === 'completed')

    return {
      youOwe: pending
        .filter(x => x.direction === 'owe')
        .reduce((sum, x) => sum + x.amount, 0),

      owedToYou: pending
        .filter(x => x.direction === 'receive')
        .reduce((sum, x) => sum + x.amount, 0),

      pending: pending.length,
      completed: completed.length
    }
  }, [records])

  const addSettlement = e => {
    e.preventDefault()

    if (!name.trim() || Number(amount) <= 0) return

    const newRecord = {
      id: crypto.randomUUID(),
      name: name.trim(),
      amount: Number(amount),
      description: description.trim() || 'Personal settlement',
      direction,
      status: 'pending',
      createdAt: new Date().toISOString(),
      settledAt: null
    }

    setRecords(prev => [newRecord, ...prev])
    setName('')
    setAmount('')
    setDescription('')
    setDirection('owe')
    setShowForm(false)
  }

  const settleRecord = id => {
    setRecords(prev =>
      prev.map(item =>
        item.id === id
          ? {
              ...item,
              status: 'completed',
              settledAt: new Date().toISOString()
            }
          : item
      )
    )
  }

  const deleteRecord = id => {
    setRecords(prev => prev.filter(item => item.id !== id))
  }

  const money = value =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(value)

  const pendingRecords = records.filter(x => x.status === 'pending')
  const completedRecords = records.filter(x => x.status === 'completed')

  return (
    <div className="space-y-7 text-white">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Settlements</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage money you owe and money owed to you.
          </p>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-500"
        >
          <Plus size={18} />
          Add Settlement
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="You Owe"
          amount={money(totals.youOwe)}
          icon={ArrowUpRight}
          color="text-rose-400"
        />

        <SummaryCard
          title="Owed to You"
          amount={money(totals.owedToYou)}
          icon={ArrowDownLeft}
          color="text-emerald-400"
        />

        <SummaryCard
          title="Pending Settlements"
          amount={totals.pending}
          icon={Clock}
          color="text-amber-400"
          suffix="payments"
        />

        <SummaryCard
          title="Completed Settlements"
          amount={totals.completed}
          icon={CheckCircle2}
          color="text-blue-400"
          suffix="payments"
        />

      </div>

      {/* Pending settlements */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-5 flex items-center gap-2">
          <HandCoins className="text-violet-400" />
          <h2 className="text-lg font-semibold">Pending Settlements</h2>
        </div>

        {pendingRecords.length === 0 ? (
          <EmptyState message="No pending settlements. Add one to get started." />
        ) : (
          <div className="space-y-3">
            {pendingRecords.map(item => (
              <SettlementRow
                key={item.id}
                item={item}
                money={money}
                onSettle={settleRecord}
                onDelete={deleteRecord}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed history */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-5 flex items-center gap-2">
          <CheckCircle2 className="text-emerald-400" />
          <h2 className="text-lg font-semibold">Settlement History</h2>
        </div>

        {completedRecords.length === 0 ? (
          <EmptyState message="Your completed payments will appear here." />
        ) : (
          <div className="space-y-3">
            {completedRecords.map(item => (
              <SettlementRow
                key={item.id}
                item={item}
                money={money}
                onDelete={deleteRecord}
                completed
              />
            ))}
          </div>
        )}
      </section>

      {/* Add settlement modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={addSettlement}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Add Settlement</h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Person's Name
              </label>
              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter person's name"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Amount (₹)
              </label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Settlement Type
              </label>
              <select
                value={direction}
                onChange={e => setDirection(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white"
              >
                <option value="owe">I owe this person</option>
                <option value="receive">This person owes me</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Description
              </label>
              <input
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g. Lunch, Travel, Shopping"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-violet-600 p-3 font-semibold hover:bg-violet-500"
            >
              Save Settlement
            </button>
          </form>
        </div>
      )}

    </div>
  )
}

function SummaryCard({ title, amount, icon: Icon, color, suffix }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <Icon size={20} className={color} />
      </div>
      <p className="text-2xl font-bold">
        {amount}
        {suffix && (
          <span className="ml-2 text-sm font-normal text-slate-400">
            {suffix}
          </span>
        )}
      </p>
    </div>
  )
}

function SettlementRow({ item, money, onSettle, onDelete, completed }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-violet-500/15 text-violet-300">
          <Wallet size={20} />
        </div>

        <div>
          <p className="font-semibold">{item.name}</p>
          <p className="text-xs text-slate-400">{item.description}</p>
          <p className="mt-1 text-xs text-slate-500">
            {completed && item.settledAt
              ? `Settled ${new Date(item.settledAt).toLocaleDateString('en-IN')}`
              : `Added ${new Date(item.createdAt).toLocaleDateString('en-IN')}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="text-right">
          <p className={`font-bold ${item.direction === 'owe' ? 'text-rose-400' : 'text-emerald-400'}`}>
            {money(item.amount)}
          </p>
          <p className="text-xs text-slate-400">
            {item.direction === 'owe' ? 'You owe' : 'Owes you'}
          </p>
        </div>

        {completed ? (
          <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400">
            Completed
          </span>
        ) : (
          <button
            onClick={() => onSettle(item.id)}
            className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25"
          >
            Settle Up
          </button>
        )}

        <button
          onClick={() => onDelete(item.id)}
          title="Delete settlement"
          className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  )
}

function EmptyState({ message }) {
  return (
    <div className="py-10 text-center">
      <Wallet size={30} className="mx-auto mb-3 text-slate-600" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  )
}
