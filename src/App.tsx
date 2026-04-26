import { useState, useEffect } from 'react';
import { 
  Play, 
  Square, 
  TrendingUp, 
  Wallet, 
  Activity, 
  AlertCircle, 
  ArrowUpRight, 
  RefreshCcw,
  LayoutDashboard,
  ArrowRightLeft,
  Settings,
  LogOut,
  ChevronRight,
  Plus,
  History,
  ShieldAlert,
  Bell,
  Terminal,
  Zap,
  Rocket,
  Search,
  CreditCard,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import WalletView from './components/WalletView';
import UnifiedAdminView from './components/admin/UnifiedAdminView';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [serverState, setServerState] = useState<any>(null);

  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [exchangeForm, setExchangeForm] = useState({ name: 'Binance', key: '', secret: '', password: '' });
  const [syncingEx, setSyncingEx] = useState<string | null>(null);

  // Sync with Backend
  const syncState = async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error("Server down");
      const data = await res.json();
      setServerState(data);
    } catch (e) {
      console.error("Backend sync failed", e);
    }
  };

  useEffect(() => {
    syncState();
    const interval = setInterval(syncState, 2000); // Polling every 2s
    return () => clearInterval(interval);
  }, []);

  const toggleBot = async () => {
    setLoading(true);
    try {
      const action = serverState?.bot_running ? 'stop' : 'start';
      await fetch('/api/bot/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      await syncState();
    } finally {
      setLoading(false);
    }
  };

  const updateBotMode = async (mode: string) => {
    await fetch('/api/bot/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode })
    });
    syncState();
  };

  const executeManualTrade = async (oppId: string) => {
    await fetch('/api/trade/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oppId })
    });
    syncState();
  };

  const connectExchange = async () => {
    setLoading(true);
    try {
      await fetch('/api/exchange/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exchangeForm)
      });
      setShowExchangeModal(false);
      setExchangeForm({ name: 'Binance', key: '', secret: '', password: '' });
      await syncState();
    } finally {
      setLoading(false);
    }
  };

  const refreshExchange = async (name: string) => {
    setSyncingEx(name);
    try {
      await fetch('/api/exchange/connect', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ name, key: 'refresh', secret: 'refresh' })
      });
      await syncState();
    } finally {
      setSyncingEx(null);
    }
  };

  const [showBuyModal, setShowBuyModal] = useState(false);
  const [buyForm, setBuyForm] = useState({ exchange: '', symbol: 'BTC/USDT', amountUsd: '' });

  const executeBuy = async () => {
    if (!buyForm.exchange) {
      alert("Please select an exchange first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/trade/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buyForm)
      });
      const data = await res.json();
      if (res.ok) {
        setShowBuyModal(false);
        setBuyForm({ ...buyForm, amountUsd: '' });
        await syncState();
      } else {
        alert(data.error || "Order failed. Please re-sync your API keys.");
      }
    } catch (err) {
      alert("Network error. Checking system connectivity...");
    } finally {
      setLoading(false);
    }
  };

  const isRunning = serverState?.bot_running;
  const opportunities = serverState?.opportunities || [];
  const logs = serverState?.logs || [];
  const walletBalance = serverState?.wallet_balance_usd || 0;
  const historyData = serverState?.history || [];
  const stats = serverState?.stats || {};

  return (
    <div className="min-h-screen bg-bg-main text-text-primary flex">
      {/* Sidebar */}
      <aside className="w-64 bg-bg-sidebar border-r border-border-dim flex flex-col p-6 space-y-8 sticky top-0 h-screen z-30">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-brand-primary rounded-md flex items-center justify-center font-bold text-white">
            A
          </div>
          <span className="text-lg font-bold tracking-tight text-text-value">ArbiTrade <span className="text-brand-primary">Bot</span></span>
        </div>

        <div className="space-y-1 overflow-y-auto scrollbar-hide flex-1">
          <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mb-3 opacity-50">Core Engine</p>
          <nav className="space-y-1">
            <NavItem id="dashboard" icon={<LayoutDashboard size={18} />} label="Command Center" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <NavItem id="simulation" icon={<Rocket size={18} />} label="Simulation Stage" active={activeTab === 'simulation'} onClick={() => setActiveTab('simulation')} />
            <NavItem id="wallet" icon={<Wallet size={18} />} label="Balance & Funding" active={activeTab === 'wallet'} onClick={() => setActiveTab('wallet')} />
            <NavItem id="exchanges" icon={<ArrowRightLeft size={18} />} label="Exchange Sync" active={activeTab === 'exchanges'} onClick={() => setActiveTab('exchanges')} />
            <NavItem id="history" icon={<History size={18} />} label="Trade History" active={activeTab === 'history'} onClick={() => setActiveTab('dashboard')} />
            <NavItem id="logs" icon={<Terminal size={18} />} label="System Logs" active={activeTab === 'view_logs'} onClick={() => setActiveTab('view_logs')} />
            <NavItem id="risk" icon={<ShieldAlert size={18} />} label="Risk & Safety" active={activeTab === 'risk'} onClick={() => setActiveTab('risk')} />
            <NavItem id="notifications" icon={<Bell size={18} />} label="Alerts" active={activeTab === 'notifications'} onClick={() => setActiveTab('notifications')} />
          </nav>

          <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mt-8 mb-3 opacity-50">Vault Admin</p>
          <nav className="space-y-1">
             <NavItem id="admin" icon={<ShieldCheck size={18} />} label="Terminal HQ" active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} />
          </nav>
        </div>

        <div className="pt-8 border-t border-border-dim">
          <div className="bg-bg-card p-4 rounded-xl border border-border-dim mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] text-text-secondary uppercase font-bold tracking-wider">Engine Status</span>
              <button 
                onClick={toggleBot}
                disabled={loading}
                className={`w-10 h-5 rounded-full transition-all relative shadow-inner ${isRunning ? 'bg-brand-success' : 'bg-bg-main border border-border-dim'}`}
              >
                <div className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-lg transition-all ${isRunning ? 'right-0.5' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold ${isRunning ? 'bg-brand-success/10 text-brand-success animate-pulse' : 'bg-red-500/10 text-red-500'}`}>
                {isRunning ? 'ON' : 'OFF'}
              </div>
              <div className="overflow-hidden">
                <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider">User Node</p>
                <p className="text-xs font-medium truncate text-text-value">#ABT-9921-X</p>
              </div>
            </div>
          </div>
          <button className="flex items-center space-x-3 text-text-secondary hover:text-white transition-colors w-full px-4 text-sm font-medium">
            <LogOut size={18} />
            <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {activeTab === 'admin' ? (
          <UnifiedAdminView onReturn={() => setActiveTab('dashboard')} />
        ) : (
          <>
            {/* Top Navbar */}
            <header className="h-[64px] bg-bg-nav/80 backdrop-blur-md border-b border-border-dim flex items-center justify-between px-8 sticky top-0 z-20">
          <div className="flex items-center space-x-4">
            <h1 className="text-sm font-bold tracking-tight uppercase text-text-secondary">
              SYSTEM / {activeTab.toUpperCase()}
            </h1>
            <div className="h-4 w-[1px] bg-border-dim" />
            <div className="flex items-center space-x-2 text-[10px] font-bold text-brand-info">
              <Activity size={12} />
              <span>API HEALTH: {stats.apiHealth || 'SCANNING...'}</span>
            </div>
            <button 
              onClick={() => setActiveTab('view_logs')}
              className="flex items-center space-x-2 text-[10px] font-bold text-text-secondary hover:text-brand-primary transition-colors border-l border-border-dim pl-4 ml-4"
            >
              <Terminal size={12} />
              <span>SYSTEM LOGS</span>
            </button>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-4">
              <div className="flex flex-col items-end">
                <span className="text-[9px] text-text-secondary uppercase font-bold tracking-widest opacity-60">Total Equity</span>
                <span className="text-sm font-bold text-text-value">${walletBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="h-6 w-[1px] bg-border-dim" />

            <div className="flex items-center bg-bg-card border border-border-dim rounded-md overflow-hidden">
              {(['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => updateBotMode(mode)}
                  className={`px-3 py-1.5 text-[9px] font-bold transition-all ${serverState?.execution_mode === mode ? 'bg-brand-primary text-white shadow-inner' : 'text-text-secondary hover:text-text-primary'}`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button 
              onClick={toggleBot}
              disabled={loading}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md text-xs font-bold transition-all ${
                isRunning 
                ? 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20' 
                : 'bg-brand-primary text-white hover:opacity-90 shadow-lg shadow-brand-primary/20'
              }`}
            >
              {loading ? <RefreshCcw className="animate-spin" size={14} /> : (isRunning ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />)}
              <span>{isRunning ? 'SHUTDOWN' : 'ACTIVATE BOT'}</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          <div className="p-8 pb-20">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && (
                <motion.div 
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Stats Row */}
                  <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Total PnL (24h)" value={`+$${stats.dailyProfit?.toFixed(2) || '0.00'}`} trend={`↑ 12.4% vs yesterday`} icon={<TrendingUp size={16} className="text-brand-success" />} />
                    <StatCard title="Wallet Balance" value={`$${walletBalance.toLocaleString()}`} trend={`≈ ₦ ${(walletBalance * (serverState?.usdToNgnRate || 1530)).toLocaleString()}`} icon={<Wallet size={16} className="text-brand-primary" />} />
                    <StatCard title="Engine Success Rate" value={`${stats.successRate}%`} trend={`${stats.totalTrades} Total Trades`} icon={<Activity size={16} className="text-brand-info" />} />
                    <StatCard title="Active Executions" value={stats.activeExecutions || 0} trend="Current system latency: 45ms" icon={<RefreshCcw size={16} className="text-orange-400" />} />
                  </section>

                  <div className="flex space-x-4">
                    <button 
                      onClick={() => setActiveTab('wallet')}
                      className="flex-1 p-4 bg-brand-primary/5 border border-brand-primary/20 rounded-xl flex items-center justify-between group hover:bg-brand-primary hover:border-brand-primary transition-all shadow-sm"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="p-3 bg-brand-primary text-white rounded-lg group-hover:bg-white group-hover:text-brand-primary transition-colors">
                          <CreditCard size={20} />
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-text-secondary group-hover:text-white/70">Secure Gate</p>
                          <p className="text-sm font-bold text-text-value group-hover:text-white">Fund App Wallet (Debit Card)</p>
                        </div>
                      </div>
                      <ChevronRight className="text-text-secondary group-hover:text-white transition-colors" />
                    </button>
                    <button 
                      onClick={() => setActiveTab('exchanges')}
                      className="flex-1 p-4 bg-bg-card border border-border-dim rounded-xl flex items-center justify-between group hover:border-brand-primary transition-all shadow-sm"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="p-3 bg-bg-main text-brand-info rounded-lg group-hover:bg-brand-info group-hover:text-white transition-colors">
                          <ArrowRightLeft size={20} />
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-text-secondary group-hover:text-brand-info">API Bridge</p>
                          <p className="text-sm font-bold text-text-value group-hover:text-brand-info">Buy Coins on Markets</p>
                        </div>
                      </div>
                      <ChevronRight className="text-text-secondary group-hover:text-brand-info transition-colors" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* Opportunities Table */}
                    <div className="xl:col-span-2 card overflow-hidden flex flex-col min-h-[450px]">
                      <div className="p-4 border-b border-border-dim flex items-center justify-between bg-bg-card/30">
                        <h2 className="text-xs font-bold uppercase tracking-widest flex items-center space-x-2">
                          <Rocket size={14} className="text-brand-primary" />
                          <span>Arbitrage Vector Stream</span>
                        </h2>
                        <div className="status-pill text-[10px] animate-pulse">
                          <div className="status-dot"></div>
                          LIVE FEED
                        </div>
                      </div>
                      <div className="flex-1 overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                          <thead>
                            <tr className="text-text-secondary border-b border-border-dim bg-bg-sidebar/30 font-bold">
                              <th className="px-6 py-4 uppercase text-[10px] tracking-wider">Asset</th>
                              <th className="px-6 py-4 uppercase text-[10px] tracking-wider">Execution Route</th>
                              <th className="px-6 py-4 uppercase text-[10px] tracking-wider">Yield Spread</th>
                              <th className="px-6 py-4 uppercase text-[10px] tracking-wider">Estim. PnL</th>
                              <th className="px-6 py-4 uppercase text-[10px] tracking-wider text-right">Order</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            <AnimatePresence initial={false}>
                              {opportunities.length === 0 ? (
                                <motion.tr key="empty">
                                  <td colSpan={5} className="px-4 py-24 text-center">
                                    <div className="flex flex-col items-center justify-center space-y-4 opacity-40">
                                      <Search size={40} />
                                      <div className="space-y-1">
                                        <p className="text-sm font-bold uppercase tracking-widest">Scanning Vectors...</p>
                                        <p className="text-[10px]">{isRunning ? 'Identifying liquidity overlaps...' : 'Activate bot instance to start mining.'}</p>
                                      </div>
                                    </div>
                                  </td>
                                </motion.tr>
                              ) : (
                                opportunities.map((opp: any) => (
                                  <motion.tr 
                                    key={opp.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="hover:bg-bg-sidebar/40 transition-colors group"
                                  >
                                    <td className="px-6 py-4">
                                      <div className="flex flex-col">
                                        <span className="font-bold text-text-value text-sm">{opp.symbol}</span>
                                        <span className="text-[9px] text-brand-primary font-bold tracking-widest mt-1 opacity-60">SCORE: {opp.score.toFixed(0)} CP</span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex items-center space-x-2 text-[10px] font-bold">
                                        <span className="bg-bg-main border border-border-dim px-2 py-1 rounded shadow-sm">{opp.buy_exchange}</span>
                                        <ChevronRight size={10} className="text-text-secondary" />
                                        <span className="bg-bg-main border border-border-dim px-2 py-1 rounded shadow-sm">{opp.sell_exchange}</span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="text-brand-success font-bold text-sm">+{opp.spread.toFixed(2)}%</span>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="text-brand-success font-bold font-mono text-sm">+${opp.profit_usd.toFixed(2)}</span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <button 
                                        onClick={() => executeManualTrade(opp.id)}
                                        className="bg-brand-primary text-white text-[10px] font-bold px-4 py-1.5 rounded uppercase tracking-wider shadow-lg shadow-brand-primary/10 hover:shadow-brand-primary/30 transition-all"
                                      >
                                        Execute
                                      </button>
                                    </td>
                                  </motion.tr>
                                ))
                              )}
                            </AnimatePresence>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Side Panels */}
                    <div className="space-y-6">
                      {/* Telemetry Stream */}
                      <div className="card h-[400px] flex flex-col">
                        <div className="p-4 border-b border-border-dim flex items-center justify-between bg-bg-card/20">
                          <h2 className="text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2">
                            <Terminal size={14} className="text-brand-primary" />
                            <span>System Logs</span>
                          </h2>
                          <button 
                            onClick={() => setActiveTab('view_logs')}
                            className="text-[8px] font-bold text-brand-primary hover:underline uppercase tracking-widest"
                          >
                            View Full Logs
                          </button>
                          <div className="flex items-center space-x-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-brand-success animate-pulse"></div>
                             <span className="text-[8px] font-bold opacity-60 uppercase">Realtime</span>
                          </div>
                        </div>
                        <div className="flex-1 bg-[#020202] p-4 overflow-y-auto space-y-3 font-mono text-[9px] scrollbar-hide">
                          {logs.length === 0 && <p className="text-text-secondary italic opacity-30 py-20 text-center uppercase tracking-widest">Awaiting system boot...</p>}
                          {logs.map((log: any) => (
                            <div key={log.id} className="flex space-x-2 leading-relaxed border-l-2 border-border-dim/10 pl-3">
                              <span className="text-text-secondary font-bold opacity-30 whitespace-nowrap">
                                {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
                              </span>
                              <span className={`${log.level === 'error' ? 'text-red-500' : log.level === 'success' ? 'text-brand-success' : 'text-text-primary/60'}`}>
                                {log.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Equity Summary */}
                      <div className="card p-6">
                        <h2 className="text-[10px] font-bold uppercase tracking-widest mb-4 opacity-50">Settled Liquidity</h2>
                        <div className="space-y-4">
                          <BalanceRow name="USDT (Staked)" amount={`${(walletBalance * 0.82).toLocaleString()} USDT`} icon="U" color="bg-brand-success" />
                          <BalanceRow name="BTC (Collateral)" amount={`${(walletBalance * 0.000015).toFixed(4)} BTC`} icon="B" color="bg-orange-500" />
                          <BalanceRow name="ETH (Pool)" amount={`${(walletBalance * 0.00028).toFixed(4)} ETH`} icon="E" color="bg-brand-info" />
                        </div>
                        <button 
                          onClick={() => setActiveTab('wallet')}
                          className="w-full mt-6 py-2.5 bg-bg-main border border-border-dim rounded text-[9px] font-bold text-text-secondary hover:text-white transition-all uppercase tracking-widest"
                        >
                          Engine Liquidity Management
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'simulation' && (
                <motion.div key="simulation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="card p-8 bg-bg-card border-brand-primary/20">
                      <h2 className="text-sm font-bold uppercase tracking-widest mb-6 flex items-center space-x-2">
                        <Rocket size={16} className="text-brand-primary" />
                        <span>Live Sandbox Feed</span>
                      </h2>
                      <div className="space-y-4">
                        <div className="p-4 bg-bg-main border border-border-dim rounded-lg">
                           <div className="flex justify-between items-center mb-2">
                              <span className="text-[10px] font-bold text-text-secondary">SANDBOX EQUITY</span>
                              <span className="text-brand-success font-bold">$50,000.00</span>
                           </div>
                           <div className="w-full h-1 bg-border-dim rounded-full overflow-hidden">
                              <div className="w-3/4 h-full bg-brand-primary" />
                           </div>
                        </div>
                        <button className="w-full py-3 bg-brand-primary text-white rounded font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-brand-primary/20">
                           Inject $10,000 Dummy Funds
                        </button>
                      </div>
                    </div>
                    <div className="card p-8">
                       <h2 className="text-sm font-bold uppercase tracking-widest mb-6">Outcome Analysis</h2>
                       <div className="space-y-4 opacity-50 italic text-xs">
                          <p>Waiting for sandbox execution sequence...</p>
                          <div className="h-64 border border-border-dim rounded flex items-center justify-center">
                             <span>Simulation Graph Rendering...</span>
                          </div>
                       </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'notifications' && (
                <motion.div key="notifications" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 max-w-2xl mx-auto">
                   {[
                     { title: "Liquidity Alert", msg: "Binance balance below $1,000", time: "2m ago", type: "warning" },
                     { title: "Settlement Success", msg: "Trade TR-9921 resolved successfully (+ $1.40)", time: "15m ago", type: "success" },
                     { title: "Connection Stable", msg: "Successfully re-synced Bybit API node", time: "1h ago", type: "info" }
                   ].map((n, i) => (
                     <div key={i} className={`p-4 card border-l-4 ${n.type === 'warning' ? 'border-orange-500' : n.type === 'success' ? 'border-brand-success' : 'border-brand-info'}`}>
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="text-xs font-bold uppercase tracking-widest">{n.title}</h4>
                          <span className="text-[9px] text-text-secondary mono">{n.time}</span>
                        </div>
                        <p className="text-xs text-text-secondary">{n.msg}</p>
                     </div>
                   ))}
                </motion.div>
              )}

              {activeTab === 'history' && (
                <motion.div 
                  key="history"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <div className="card overflow-hidden">
                    <div className="p-6 border-b border-border-dim flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-widest">Trade Execution History</h2>
                      <div className="flex space-x-6 text-[10px] font-bold uppercase tracking-widest text-text-secondary">
                        <div className="flex items-center space-x-2">
                           <span>Success:</span>
                           <span className="text-brand-success">{stats.successRate}%</span>
                        </div>
                        <div className="flex items-center space-x-2">
                           <span>Total:</span>
                           <span className="text-text-primary">{stats.totalTrades}</span>
                        </div>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-bg-sidebar/50 text-text-secondary font-bold">
                          <tr>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider">EXEC TIME</th>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider">ASSET PAIR</th>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider">DIRECTION</th>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider">MODE</th>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider">STATUS</th>
                            <th className="px-6 py-4 uppercase text-[10px] tracking-wider text-right">PnL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-dim">
                          {historyData.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-24 text-center opacity-40 uppercase tracking-widest text-[10px] font-bold">No historical data in current sequence.</td></tr>
                          ) : (
                            historyData.map((t: any) => (
                              <tr key={t.id} className="hover:bg-bg-sidebar/30 transition-colors">
                                <td className="px-6 py-4 text-[10px] mono text-text-secondary">
                                  {new Date(t.timestamp).toLocaleTimeString()}
                                </td>
                                <td className="px-6 py-4 font-bold text-text-value">{t.symbol}</td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center space-x-2 text-[10px] font-bold opacity-60">
                                    <span className="bg-bg-main border border-border-dim px-2 py-0.5 rounded">{t.buy_exchange}</span>
                                    <ChevronRight size={10} className="text-brand-primary" />
                                    <span className="bg-bg-main border border-border-dim px-2 py-0.5 rounded">{t.sell_exchange}</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <span className={`text-[9px] px-2 py-0.5 rounded border font-bold ${t.mode === 'CONSERVATIVE' ? 'border-brand-info text-brand-info' : t.mode === 'MODERATE' ? 'border-brand-primary text-brand-primary' : 'border-red-500 text-red-500'}`}>
                                    {t.mode}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center space-x-2">
                                    <div className={`w-1.5 h-1.5 rounded-full ${t.status === 'COMPLETED' ? 'bg-brand-success shadow-[0_0_8px_rgba(34,197,94,0.5)]' : t.status === 'EXECUTING' ? 'bg-brand-primary animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,44,44,0.5)]'}`} />
                                    <span className="font-bold text-[10px] tracking-widest uppercase opacity-80">{t.status}</span>
                                  </div>
                                </td>
                                <td className={`px-6 py-4 text-right font-bold mono text-sm ${t.profit >= 0 ? 'text-brand-success' : 'text-red-400'}`}>
                                  {t.status === 'EXECUTING' ? <RefreshCcw size={14} className="ml-auto animate-spin opacity-30" /> : `${t.profit >= 0 ? '+' : '-'}$${Math.abs(t.profit).toFixed(2)}`}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'risk' && (
                <motion.div key="risk" className="space-y-6 max-w-4xl">
                  <div className="card p-8">
                    <h2 className="text-lg font-bold mb-8 uppercase tracking-widest flex items-center space-x-3 text-white">
                      <ShieldAlert className="text-brand-primary" />
                      <span>Security & Safety Matrix</span>
                    </h2>
                    
                    <div className="space-y-8">
                      <div className="flex items-center justify-between p-6 bg-red-500/5 border border-red-500/20 rounded-xl hover:bg-red-500/10 transition-colors">
                        <div>
                          <h3 className="font-bold text-red-400 uppercase text-xs tracking-widest">Master Circuit Breaker</h3>
                          <p className="text-[10px] text-text-secondary mt-1 max-w-md">Instantly terminates all bot sequences if market anomalies (&gt;5% spread) are detected. Protects against honeypots and flash loan attacks.</p>
                        </div>
                        <button 
                          onClick={() => fetch('/api/bot/control', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ circuit_breaker: !serverState?.circuit_breaker_enabled }) }).then(syncState)}
                          className={`w-14 h-7 rounded-full transition-all relative shadow-inner ${serverState?.circuit_breaker_enabled ? 'bg-brand-success' : 'bg-bg-main border border-border-dim'}`}
                        >
                          <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-lg transition-all ${serverState?.circuit_breaker_enabled ? 'right-1' : 'left-1'}`} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 bg-bg-card border border-border-dim rounded-xl">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-4">Max Daily Drawdown</h4>
                          <input type="range" className="w-full accent-brand-primary h-1.5" />
                          <div className="flex justify-between mt-3 text-[10px] font-bold text-brand-primary">
                            <span>$250.00</span>
                            <span className="bg-brand-primary/10 px-2 py-0.5 rounded">LIMIT: $2,500.00</span>
                          </div>
                        </div>
                        <div className="p-6 bg-bg-card border border-border-dim rounded-xl">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-4">Slippage Tolerance</h4>
                          <div className="flex space-x-2">
                             {[0.1, 0.5, 1.0, 2.0].map(v => (
                               <button key={v} className={`flex-1 py-2.5 border border-border-dim rounded text-[10px] font-bold transition-all ${v === 0.5 ? 'border-brand-primary text-brand-primary bg-brand-primary/5 shadow-inner' : 'hover:border-text-primary text-text-secondary'}`}>{v}%</button>
                             ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'wallet' && <WalletView balance={walletBalance} serverState={serverState} onSync={syncState} setActiveTab={setActiveTab} />}
              
              {activeTab === 'view_logs' && (
                <motion.div key="view_logs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="card flex flex-col h-[70vh]">
                    <div className="p-6 border-b border-border-dim flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Terminal className="text-brand-primary" size={20} />
                        <h2 className="text-sm font-bold uppercase tracking-widest">Master System Log Buffer</h2>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2 text-[10px] font-bold text-brand-success">
                          <Activity size={14} />
                          <span>LIVE NODE CONNECTION: ACTIVE</span>
                        </div>
                        <button 
                          onClick={() => setActiveTab('dashboard')}
                          className="px-4 py-2 bg-bg-main border border-border-dim rounded text-[10px] font-bold uppercase tracking-widest hover:text-white transition-all"
                        >
                          Return to HQ
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 bg-[#020202] p-8 overflow-y-auto space-y-4 font-mono text-xs overflow-x-hidden">
                      {logs.length === 0 && <p className="text-text-secondary italic text-center py-20 uppercase tracking-widest opacity-40">Awaiting encrypted handshakes...</p>}
                      {logs.map((log: any) => (
                        <div key={log.id} className="flex space-x-4 leading-relaxed group">
                          <span className="text-text-secondary font-bold opacity-30 whitespace-nowrap min-w-[80px]">
                            [{new Date(log.timestamp).toLocaleTimeString([], { hour12: false, fractionalSecondDigits: 3 })}]
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold h-fit ${
                            log.level === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 
                            log.level === 'success' ? 'bg-brand-success/10 text-brand-success border border-brand-success/20' : 
                            'bg-brand-primary/10 text-brand-primary border border-brand-primary/20'
                          }`}>
                            {log.level?.toUpperCase() || 'INFO'}
                          </span>
                          <span className={`${log.level === 'error' ? 'text-red-400' : log.level === 'success' ? 'text-brand-success' : 'text-text-primary/70'}`}>
                            {log.message}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'exchanges' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Object.entries(serverState?.exchange_balances || {}).map(([name, data]: [string, any]) => (
                    <div key={name} className="card p-6 hover:shadow-2xl hover:shadow-brand-primary/5 transition-all group min-h-[250px] flex flex-col">
                      <div className="flex items-center justify-between mb-6">
                         <h3 className="font-bold text-text-value uppercase tracking-widest text-sm">{name}</h3>
                         <div className="status-pill text-[9px] border shadow-sm">
                            <div className="status-dot"></div>
                            SYNCHRONIZED
                         </div>
                      </div>
                      <div className="space-y-2 flex-1 overflow-y-auto max-h-[150px] pr-2 scrollbar-hide">
                        {Object.entries(data.assets || {}).length > 0 ? (
                          Object.entries(data.assets).map(([token, val]: [string, any]) => (
                            <div key={token} className="flex justify-between text-xs p-3 bg-bg-main rounded-lg border border-border-dim group-hover:border-brand-primary/30 transition-colors mb-2 last:mb-0">
                              <span className="text-text-secondary font-bold uppercase text-[9px] tracking-widest">{token}</span>
                              <span className="font-bold mono text-sm">{token === 'USDT' || token === 'USDC' ? '$' : ''}{val.toLocaleString(undefined, { maximumFractionDigits: token === 'USDT' ? 2 : 6 })} {token !== 'USDT' && token !== 'USDC' ? token : ''}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] text-text-secondary italic text-center py-4 opacity-40 uppercase font-bold tracking-widest">No assets detected</p>
                        )}
                      </div>
                      <div className="flex space-x-2 mt-4">
                        <button 
                          onClick={() => refreshExchange(name)}
                          disabled={syncingEx === name}
                          className="flex-1 py-3 bg-bg-sidebar border border-border-dim rounded-md text-[9px] font-bold uppercase tracking-widest hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all shadow-sm flex items-center justify-center space-x-2"
                        >
                          {syncingEx === name ? <RefreshCcw size={12} className="animate-spin" /> : null}
                          <span>{syncingEx === name ? 'Syncing...' : 'Sync'}</span>
                        </button>
                        <button 
                          onClick={() => {
                            setBuyForm({ ...buyForm, exchange: name });
                            setShowBuyModal(true);
                          }}
                          className="flex-1 py-3 bg-white text-black rounded-md text-[9px] font-bold uppercase tracking-widest hover:bg-brand-success hover:text-white transition-all shadow-sm flex items-center justify-center space-x-2"
                        >
                          <CreditCard size={12} />
                          <span>Buy Assets</span>
                        </button>
                      </div>
                    </div>
                  ))}
                  <button 
                    onClick={() => setShowExchangeModal(true)}
                    className="card p-6 border-dashed border-2 border-border-dim flex flex-col items-center justify-center space-y-4 opacity-40 hover:opacity-100 hover:border-brand-primary hover:text-brand-primary transition-all"
                  >
                    <Plus size={32} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Inject API Endpoints</span>
                  </button>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Exchange Modal */}
        <AnimatePresence>
          {showExchangeModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowExchangeModal(false)}
                className="absolute inset-0 bg-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-md card p-8 shadow-2xl"
              >
                <h2 className="text-xl font-bold mb-1 uppercase tracking-widest">Connect Mainnet</h2>
                <p className="text-text-secondary text-[10px] mb-8 font-bold uppercase tracking-wider opacity-60">Authorize ArbiTrade protocol access to your exchange balance.</p>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Exchange Provider</label>
                    <select 
                      value={exchangeForm.name}
                      onChange={(e) => setExchangeForm({ ...exchangeForm, name: e.target.value })}
                      className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1 appearance-none"
                    >
                      {['Binance', 'Bybit', 'KuCoin', 'OKX', 'Kraken', 'Bitfinex'].map(ex => <option key={ex} value={ex}>{ex}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Read/Write API Key</label>
                    <input 
                      type="password" 
                      value={exchangeForm.key}
                      onChange={(e) => setExchangeForm({ ...exchangeForm, key: e.target.value })}
                      placeholder="Enter Key"
                      className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">API Secret Phrase</label>
                    <input 
                      type="password" 
                      value={exchangeForm.secret}
                      onChange={(e) => setExchangeForm({ ...exchangeForm, secret: e.target.value })}
                      placeholder="Enter Secret"
                      className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1"
                    />
                  </div>

                  {(exchangeForm.name === 'KuCoin' || exchangeForm.name === 'OKX') && (
                    <div>
                      <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">API Passphrase (Required for {exchangeForm.name})</label>
                      <input 
                        type="password" 
                        value={exchangeForm.password}
                        onChange={(e) => setExchangeForm({ ...exchangeForm, password: e.target.value })}
                        placeholder="Enter Passphrase"
                        className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1"
                      />
                    </div>
                  )}

                  <div className="pt-4">
                    <button 
                      onClick={connectExchange}
                      disabled={!exchangeForm.key || !exchangeForm.secret || loading}
                      className="w-full bg-brand-primary text-white py-4 rounded-md font-extrabold uppercase text-xs tracking-widest hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-brand-primary/20"
                    >
                      {loading ? (
                        <div className="flex items-center space-x-2">
                          <RefreshCcw size={14} className="animate-spin" />
                          <span>Establishing Handshake...</span>
                        </div>
                      ) : 'Securely Synchronize'}
                    </button>
                    {loading && (
                      <p className="text-[9px] text-brand-info mt-3 text-center font-bold animate-pulse">
                        Note: Connection may take up to 30s depending on exchange latency.
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Buy Assets Modal */}
        <AnimatePresence>
          {showBuyModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowBuyModal(false)}
                className="absolute inset-0 bg-black/90 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-md card p-8 shadow-2xl"
              >
                <div className="flex items-center space-x-2 mb-1">
                  <h2 className="text-xl font-bold uppercase tracking-widest">Instant Buy</h2>
                  <div className="px-2 py-0.5 bg-brand-success/10 text-brand-success text-[8px] font-bold rounded border border-brand-success/20 uppercase tracking-widest">Live Node</div>
                </div>
                <p className="text-text-secondary text-[10px] mb-8 font-bold uppercase tracking-wider opacity-60">
                  Target Exchange: <span className="text-white">{buyForm.exchange}</span>
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Asset Pair</label>
                    <input 
                      type="text" 
                      value={buyForm.symbol}
                      onChange={(e) => setBuyForm({ ...buyForm, symbol: e.target.value })}
                      placeholder="e.g. BTC/USDT"
                      className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1 uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Amount (USD from Wallet Balance)</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-primary font-bold text-xs">$</span>
                      <input 
                        type="number" 
                        value={buyForm.amountUsd}
                        onChange={(e) => setBuyForm({ ...buyForm, amountUsd: e.target.value })}
                        placeholder="0.00"
                        className="w-full bg-bg-main border border-border-dim rounded-md p-3 pl-8 text-xs font-bold focus:border-brand-primary outline-none mono"
                      />
                    </div>
                    <p className="text-[9px] text-text-secondary mt-2 uppercase font-bold tracking-widest">
                      Available: <span className="text-brand-success">${(serverState?.wallet_balance_usd || 0).toLocaleString()}</span>
                    </p>
                  </div>

                  <div className="pt-4">
                    <button 
                      onClick={executeBuy}
                      disabled={!buyForm.amountUsd || Number(buyForm.amountUsd) <= 0 || loading}
                      className="w-full bg-brand-primary text-white py-4 rounded-md font-extrabold uppercase text-xs tracking-widest hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-brand-primary/20"
                    >
                      {loading ? (
                        <div className="flex items-center justify-center space-x-2">
                           <RefreshCcw size={14} className="animate-spin" />
                           <span>Broadcasting Order...</span>
                        </div>
                      ) : `Confirm Purchase on ${buyForm.exchange}`}
                    </button>
                    <p className="text-[8px] text-text-secondary mt-4 text-center uppercase font-bold leading-relaxed opacity-40">
                      Orders are executed as Market FOK (Fill or Kill) via secured API bridge.<br/>Proceed with caution.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* System Dashboard Footer */}
        <footer className="bg-bg-nav/90 backdrop-blur-md border-t border-border-dim px-8 py-3 flex items-center justify-between text-[9px] text-text-secondary font-bold tracking-widest z-20">
          <div className="flex items-center space-x-8">
             <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-success animate-pulse shadow-[0_0_6px_rgba(34,197,94,0.6)]"></div>
                <span>NODE: NGN-LGS-442</span>
             </div>
             <div className="flex items-center space-x-2">
                <Activity size={10} className="text-brand-info" />
                <span>UPTIME: 99.98%</span>
             </div>
             <div className="flex items-center space-x-2">
                <RefreshCcw size={10} className="text-orange-400" />
                <span>SYNC: {new Date().toLocaleTimeString()}</span>
             </div>
          </div>
          <div className="flex items-center space-x-8 uppercase">
             <span className="px-2 py-0.5 border border-border-dim rounded">AES-256 ENCRYPTION ACTIVE</span>
             <span>BUILD: 2.5.4-LTS</span>
          </div>
        </footer>
          </>
        )}
      </main>
    </div>
  );
}

// --- Subcomponents ---

function NavItem({ id, icon, label, active, onClick }: { id: string, icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`relative w-full flex items-center space-x-3 px-4 py-3 rounded-md text-sm font-medium transition-all group overflow-hidden ${
        active 
        ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
        : 'text-text-secondary hover:bg-bg-card hover:text-text-primary'
      }`}
    >
      <div className={`${active ? 'text-white' : 'text-text-secondary group-hover:text-brand-primary'} transition-colors relative z-10`}>
        {icon}
      </div>
      <span className="text-[10px] uppercase font-bold tracking-widest relative z-10">{label}</span>
      {active && <motion.div layoutId="nav-glow" className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-50" />}
    </button>
  );
}

function StatCard({ title, value, trend, icon }: { title: string, value: any, trend: string, icon: any }) {
  return (
    <div className="card p-6 group hover:border-brand-primary hover:translate-y-[-2px] transition-all relative overflow-hidden bg-bg-card shadow-sm">
      <div className="flex items-center justify-between mb-4 relative z-10">
        <span className="stat-label text-[9px] uppercase font-bold tracking-widest text-text-secondary opacity-70 group-hover:text-brand-primary transition-colors">{title}</span>
        <div className="p-2 bg-bg-main border border-border-dim rounded shadow-inner text-brand-primary group-hover:scale-110 transition-transform">
          {icon}
        </div>
      </div>
      <p className="stat-val text-2xl font-bold text-text-value relative z-10 tracking-tight">{value}</p>
      <p className={`text-[10px] mt-2 font-bold tracking-wider relative z-10 uppercase ${trend.includes('↑') || trend.includes('+') ? 'text-brand-success' : 'text-text-secondary opacity-60'}`}>
        {trend}
      </p>
      <div className="absolute right-0 bottom-0 w-24 h-24 bg-brand-primary/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}

function BalanceRow({ name, amount, icon, color }: { name: string, amount: string, icon: string, color: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border-subtle last:border-0 hover:bg-bg-sidebar/50 transition-all rounded-lg px-3 -mx-3 group">
      <div className="flex items-center space-x-3">
        <div className={`w-8 h-8 ${color} text-black font-extrabold rounded-md flex items-center justify-center text-[11px] shadow-sm group-hover:rotate-12 transition-transform`}>
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-bold text-text-value uppercase tracking-wider">{name}</p>
          <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest opacity-40">System Node</p>
        </div>
      </div>
      <p className="mono text-[11px] font-bold text-text-primary group-hover:text-brand-primary transition-colors">{amount}</p>
    </div>
  );
}
