import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  TrendingDown,
  PiggyBank,
  AlertCircle,
  HelpCircle,
  Zap,
  RefreshCw
} from 'lucide-react';
import { aiService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const PROMPT_SUGGESTIONS = [
  "How can I reduce my expenses by 15% this month?",
  "Analyze my spending patterns and identify unnecessary costs",
  "Summarize my budget status and alert me to overspending",
  "What is my highest expense category and how does it compare to my income?",
  "Give me personalized recommendations for building an emergency fund",
];

const AIAssistantView = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await aiService.getHistory();
        if (res.history && res.history.length > 0) {
          const formatted = [];
          res.history.forEach((h) => {
            formatted.push({ sender: 'user', text: h.query, time: h.created_at });
            formatted.push({ sender: 'ai', text: h.response, time: h.created_at, provider: h.provider });
          });
          setMessages(formatted);
        } else {
          // Welcome greeting
          setMessages([
            {
              sender: 'ai',
              text: `Hello ${user?.full_name || user?.username || 'there'}! I am your **SpendSmart 2.0 AI Financial Assistant**, powered by the **Google Gemini API**.\n\nI have authorized access to your actual financial records. I can analyze your transactions, diagnose budget leakages, suggest concrete cost cuts, and project your monthly savings.\n\nHow can I help optimize your finances today?`,
              time: new Date().toISOString(),
              provider: 'gemini'
            }
          ]);
        }
      } catch (err) {
        console.error('Failed to load AI history:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (textToSend = null) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    setInput('');
    const newMsg = { sender: 'user', text: query, time: new Date().toISOString() };
    setMessages((prev) => [...prev, newMsg]);
    setLoading(true);

    try {
      const res = await aiService.askAssistant(query);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.response,
          time: res.created_at || new Date().toISOString(),
          provider: res.provider,
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'I encountered an error analyzing your records. Please check backend connection and retry.',
          time: new Date().toISOString(),
          provider: 'error'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatMarkdown = (content) => {
    // Simple markdown renderer for bold, lists, and headers
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="font-bold text-white mt-2 mb-1 text-sm">{line.replace('### ', '')}</h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={idx} className="font-bold text-white mt-2 mb-1 text-base">{line.replace('## ', '')}</h3>;
      }
      if (line.startsWith('- ')) {
        const clean = line.replace('- ', '');
        return (
          <li key={idx} className="ml-4 list-disc text-slate-300 my-0.5">
            {formatBold(clean)}
          </li>
        );
      }
      if (line.match(/^\d+\.\s/)) {
        return (
          <p key={idx} className="ml-2 text-slate-300 my-1 font-medium">
            {formatBold(line)}
          </p>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }
      return <p key={idx} className="text-slate-200 my-1 leading-relaxed">{formatBold(line)}</p>;
    });
  };

  const formatBold = (str) => {
    const parts = str.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="text-white font-semibold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="text-fintech-cyan font-medium">{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] glass-card rounded-2xl overflow-hidden border border-dark-750">
      {/* AI Assistant Header */}
      <div className="p-4 px-6 bg-dark-850 border-b border-dark-750 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-fintech-purple to-fintech-cyan p-[2px] shadow-glow-purple">
            <div className="w-full h-full rounded-xl bg-dark-900 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-fintech-cyan" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">SpendSmart Financial Intelligence Copilot</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-fintech-purple/20 text-fintech-purpleLight border border-fintech-purple/30">
                Google Gemini API
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Authenticated & secured • Contextualized with your live MongoDB records
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-fintech-emerald" />
          <span>Private User Scoped</span>
        </div>
      </div>

      {/* Suggested Prompt Pills */}
      <div className="px-6 py-2.5 bg-dark-900/60 border-b border-dark-750/70 overflow-x-auto flex gap-2 shrink-0">
        {PROMPT_SUGGESTIONS.map((s, i) => (
          <button
            key={i}
            onClick={() => handleSend(s)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-dark-800 hover:bg-dark-750 border border-dark-700 text-[11px] text-slate-300 hover:text-white whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0"
          >
            <Zap className="w-3 h-3 text-fintech-cyan" />
            <span>{s}</span>
          </button>
        ))}
      </div>

      {/* Message Chat Area */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4">
        {initialLoading ? (
          <div className="flex items-center justify-center h-full gap-2 text-xs text-slate-400">
            <RefreshCw className="w-4 h-4 animate-spin text-fintech-purple" />
            <span>Connecting to Gemini Assistant...</span>
          </div>
        ) : (
          messages.map((m, idx) => {
            const isUser = m.sender === 'user';
            return (
              <div
                key={idx}
                className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-gradient-to-r from-fintech-purple to-fintech-cyan text-white shadow-glow-purple'
                      : 'bg-dark-800 border border-dark-700 text-fintech-cyan'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm ${
                    isUser
                      ? 'bg-dark-800 text-white border border-dark-700 rounded-tr-none'
                      : 'bg-dark-850/90 text-slate-200 border border-dark-750 rounded-tl-none shadow-card'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  ) : (
                    <div>{formatMarkdown(m.text)}</div>
                  )}

                  <div className="flex items-center justify-between gap-4 mt-2 pt-1 border-t border-dark-750/50 text-[10px] text-slate-500">
                    <span>{new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {!isUser && (
                      <span className="uppercase tracking-wider text-[9px] font-semibold text-fintech-purpleLight">
                        {m.provider === 'gemini' ? 'Gemini 2.5 Flash' : 'SpendSmart Engine'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex gap-3 max-w-xl mr-auto">
            <div className="w-8 h-8 rounded-xl bg-dark-800 border border-dark-700 flex items-center justify-center text-fintech-cyan shrink-0">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="p-4 rounded-2xl bg-dark-850 border border-dark-750 text-xs text-slate-400 rounded-tl-none flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-fintech-cyan animate-ping" />
              <span>Gemini is synthesizing authorized financial records...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Field */}
      <div className="p-4 bg-dark-850 border-t border-dark-750">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your expenses, budgets, savings, or spending patterns..."
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs sm:text-sm focus:outline-none focus:border-fintech-purple placeholder:text-slate-500 transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-glow-purple flex items-center gap-2 transition-all shrink-0"
          >
            <span>Ask</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIAssistantView;
