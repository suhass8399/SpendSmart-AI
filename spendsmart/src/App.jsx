import { Routes, Route } from 'react-router-dom'

import TopNav from './components/TopNav'
import ChatBot from './components/ChatBot'

import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import BudgetManager from './pages/BudgetManager'
import SafeToSpend from './pages/SafeToSpend'
import Settlements from './pages/Settlements'
import Advisor from './pages/Advisor'
import Forecast from './pages/Forecast'
import Anomalies from './pages/Anomalies'
import Simulator from './pages/Simulator'
import Savings from './pages/Savings'
import Health from './pages/Health'
import Subscriptions from './pages/Subscriptions'
import Goals from './pages/Goals'
import Challenges from './pages/Challenges'
import Scan from './pages/Scan'

export default function App() {
  return (
    <div className="relative min-h-screen overflow-x-clip px-3 py-4 sm:px-6 sm:py-8">
      {/* ambient glow orbs */}
      <div className="orb animate-drift -left-40 top-24 h-[420px] w-[420px] bg-fuchsia-600/70" />
      <div className="orb animate-drift -right-32 top-[-80px] h-[380px] w-[380px] bg-blue-600/60" />
      <div className="orb bottom-[-120px] left-1/3 h-[360px] w-[360px] bg-teal-500/40" />

      <div className="glass-frame relative z-10 mx-auto max-w-[1180px] rounded-[1.75rem] p-5 sm:rounded-[2rem] sm:p-10">
        <TopNav />
        <main className="mt-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/budget" element={<BudgetManager />} />
            <Route path="/safe-to-spend" element={<SafeToSpend />} />
            <Route path="/settlements" element={<Settlements />} />
            <Route path="/advisor" element={<Advisor />} />
            <Route path="/forecast" element={<Forecast />} />
            <Route path="/unusual" element={<Anomalies />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/savings" element={<Savings />} />
            <Route path="/health" element={<Health />} />
            <Route path="/subscriptions" element={<Subscriptions />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/challenges" element={<Challenges />} />
            <Route path="/scan" element={<Scan />} />
          </Routes>
        </main>
      </div>

      <ChatBot />
    </div>
  )
}
