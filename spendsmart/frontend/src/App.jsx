import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import DashboardView from './views/DashboardView';
import TransactionsView from './views/TransactionsView';
import BudgetsView from './views/BudgetsView';
import AnalyticsView from './views/AnalyticsView';
import AIAssistantView from './views/AIAssistantView';
import MLPredictionsView from './views/MLPredictionsView';
import SettingsView from './views/SettingsView';
import AuthView from './views/AuthView';
import TransactionModal from './components/TransactionModal';

const MainApp = () => {
  const { isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Global transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [defaultTxType, setDefaultTxType] = useState('expense');
  const [dataRefreshKey, setDataRefreshKey] = useState(0);

  const handleOpenTransactionModal = (type = 'expense') => {
    setEditingTx(null);
    setDefaultTxType(type);
    setTxModalOpen(true);
  };

  const handleEditTransaction = (tx) => {
    setEditingTx(tx);
    setDefaultTxType(tx.type || 'expense');
    setTxModalOpen(true);
  };

  const handleRefreshData = () => {
    setDataRefreshKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 border-2 border-fintech-purple border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Authenticating SpendSmart 2.0 session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen bg-dark-950 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Navbar
          activeTab={activeTab}
          onOpenTransactionModal={handleOpenTransactionModal}
          onRefreshData={handleRefreshData}
          setIsMobileOpen={setIsMobileOpen}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <DashboardView
              key={dataRefreshKey}
              onOpenTransactionModal={handleOpenTransactionModal}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              key={dataRefreshKey}
              onOpenTransactionModal={handleOpenTransactionModal}
              onEditTransaction={handleEditTransaction}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView key={dataRefreshKey} />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView key={dataRefreshKey} />
          )}

          {activeTab === 'ai-assistant' && (
            <AIAssistantView key={dataRefreshKey} />
          )}

          {activeTab === 'predictions' && (
            <MLPredictionsView key={dataRefreshKey} />
          )}

          {activeTab === 'settings' && (
            <SettingsView onRefreshData={handleRefreshData} />
          )}
        </main>
      </div>

      {/* Global Transaction Modal */}
      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSuccess={handleRefreshData}
        initialData={editingTx}
        defaultType={defaultTxType}
      />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
