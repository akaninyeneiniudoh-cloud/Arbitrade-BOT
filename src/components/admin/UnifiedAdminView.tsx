import { useState, useEffect } from 'react';
import { 
  Users, 
  ArrowDownCircle, 
  ShieldCheck, 
  BarChart3, 
  Settings as SettingsIcon, 
  History, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Clock,
  MoreVertical,
  Banknote,
  ShieldAlert,
  FileText,
  Lock,
  UserCheck,
  Ban,
  FileSearch,
  ExternalLink,
  ChevronRight,
  RefreshCcw,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UnifiedAdminViewProps {
  onReturn: () => void;
}

export default function UnifiedAdminView({ onReturn }: UnifiedAdminViewProps) {
  const [adminTab, setAdminTab] = useState('dashboard');
  const [stats, setStats] = useState<any>(null);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const adminName = "SuperAdmin"; // In real app, from auth

  const fetchAdminData = async () => {
    try {
      const [statsRes, withRes, usersRes, auditRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/withdrawals'),
        fetch('/api/admin/users'),
        fetch('/api/admin/audit')
      ]);
      
      const statsData = await statsRes.json();
      const withData = await withRes.json();
      const usersData = await usersRes.json();
      const auditData = await auditRes.json();

      setStats(statsData);
      setWithdrawals(withData);
      setUsers(usersData);
      setAuditLogs(auditData);
    } catch (e) {
      console.error("Admin data fetch failed", e);
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleWithdrawalAction = async (id: string, action: string, note?: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/admin/withdrawals/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, note, adminName })
      });
      if (res.ok) {
        setSelectedItem(null);
        await fetchAdminData();
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUserAction = async (userId: string, action: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/admin/users/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, adminName })
      });
      if (res.ok) {
        await fetchAdminData();
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCESS': case 'PAID': case 'VERIFIED': case 'ACTIVE': case 'APPROVED': return 'text-brand-success bg-brand-success/10 border-brand-success/20';
      case 'PENDING': case 'UNDER_REVIEW': return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
      case 'FAILED': case 'REJECTED': case 'SUSPENDED': case 'FROZEN': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'ESCALATED': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-text-secondary bg-bg-main border-border-dim';
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-main">
      {/* Admin Header */}
      <div className="bg-bg-sidebar border-b border-border-dim p-6 mb-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center space-x-3">
              <ShieldCheck className="text-brand-primary" />
              <span>Vault Operations HQ</span>
            </h1>
            <p className="text-[10px] text-text-secondary uppercase font-bold tracking-[0.2em] mt-1 opacity-60">Arbitrade Bot Admin Interface / Session: #ADM-8291</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-black/40 px-3 py-1.5 rounded-full border border-border-dim">
              <div className="w-2 h-2 bg-brand-success rounded-full animate-pulse" />
              <span className="text-[9px] font-bold text-text-secondary uppercase tracking-widest">Gateway: Stable</span>
            </div>
            <button 
              onClick={onReturn}
              className="px-4 py-2 bg-brand-primary text-white text-[10px] font-bold uppercase tracking-widest rounded hover:opacity-90 transition-all shadow-lg shadow-brand-primary/20"
            >
              Exit Terminal
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-6">
          <AdminTab id="dashboard" icon={<BarChart3 size={16} />} label="Overview" active={adminTab === 'dashboard'} onClick={() => setAdminTab('dashboard')} />
          <AdminTab id="withdrawals" icon={<ArrowDownCircle size={16} />} label="Payout Queue" active={adminTab === 'withdrawals'} onClick={() => setAdminTab('withdrawals')} count={stats?.pendingWithdrawals} />
          <AdminTab id="deposits" icon={<Plus size={16} />} label="Inflow Logs" active={adminTab === 'deposits'} onClick={() => setAdminTab('deposits')} />
          <AdminTab id="users" icon={<Users size={16} />} label="Investor List" active={adminTab === 'users'} onClick={() => setAdminTab('users')} />
          <AdminTab id="fraud" icon={<ShieldAlert size={16} />} label="Fraud & Risk" active={adminTab === 'fraud'} onClick={() => setAdminTab('fraud')} count={stats?.fraudAlerts} />
          <AdminTab id="support" icon={<FileSearch size={16} />} label="Support Desk" active={adminTab === 'support'} onClick={() => setAdminTab('support')} />
          <AdminTab id="audit" icon={<History size={16} />} label="Audit Trail" active={adminTab === 'audit'} onClick={() => setAdminTab('audit')} />
          <AdminTab id="settings" icon={<SettingsIcon size={16} />} label="Controls" active={adminTab === 'settings'} onClick={() => setAdminTab('settings')} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 pb-10 scrollbar-hide">
        <AnimatePresence mode="wait">
          {adminTab === 'dashboard' && stats && (
            <motion.div key="dash" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <AdminStatCard title="Total Liquidity Managed" value={`$${stats.totalDeposits.toLocaleString()}`} icon={<Banknote className="text-brand-success" />} trend="+₦1.2M today" />
                <AdminStatCard title="Pending Withdrawals" value={stats.pendingWithdrawals} icon={<Clock className="text-orange-400" />} trend="Avg wait: 45m" highlight={stats.pendingWithdrawals > 0} />
                <AdminStatCard title="Active Investors" value={stats.activeUsers} icon={<Users className="text-brand-primary" />} trend={`${stats.totalUsers} Total`} />
                <AdminStatCard title="Security Flags" value={stats.fraudAlerts} icon={<ShieldAlert className="text-red-500" />} trend="Critical Level" highlight={stats.fraudAlerts > 0} />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 card p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary">Global Flow Reconciliation</h3>
                    <div className="flex items-center space-x-4 text-[10px] font-bold uppercase">
                      <div className="flex items-center space-x-2"><div className="w-2 h-2 rounded-full bg-brand-primary"></div><span>Deposits</span></div>
                      <div className="flex items-center space-x-2"><div className="w-2 h-2 rounded-full bg-red-400"></div><span>Withdrawals</span></div>
                    </div>
                  </div>
                  <div className="h-64 flex flex-col justify-end space-x-4">
                    <div className="flex items-end justify-between h-48 px-8">
                       {[40, 70, 45, 90, 65, 80, 50].map((v, i) => (
                         <div key={i} className="flex flex-col items-center space-y-2 group">
                            <div className="flex space-x-1 items-end">
                               <div className="w-5 bg-brand-primary rounded-t-sm group-hover:brightness-125 transition-all" style={{ height: `${v}%` }}></div>
                               <div className="w-5 bg-red-400/60 rounded-t-sm group-hover:brightness-125 transition-all" style={{ height: `${v * 0.4}%` }}></div>
                            </div>
                            <span className="text-[8px] font-bold text-text-secondary">D-{7-i}</span>
                         </div>
                       ))}
                    </div>
                  </div>
                </div>
                <div className="card p-6">
                   <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary mb-6">Asset Concentration</h3>
                   <div className="space-y-4">
                      <AssetBar label="USD Cash Pool" value={85} color="bg-brand-success" />
                      <AssetBar label="Staked USDT" value={62} color="bg-brand-primary" />
                      <AssetBar label="Audit Pending" value={18} color="bg-orange-400" />
                      <AssetBar label="High Risk Margin" value={5} color="bg-red-500" />
                   </div>
                   <div className="mt-8 pt-6 border-t border-border-dim">
                      <p className="text-[10px] text-text-secondary leading-relaxed font-medium">All settlements reconciled against Paystack Bank-Node #3892. Real-time parity check: 99.9% Match.</p>
                   </div>
                </div>
              </div>
            </motion.div>
          )}

          {adminTab === 'withdrawals' && (
            <motion.div key="with" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden">
              <div className="p-6 border-b border-border-dim flex justify-between bg-bg-card/30">
                <div className="flex items-center space-x-4 flex-1">
                   <div className="relative flex-1 max-w-md">
                     <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                     <input 
                       type="text" 
                       placeholder="Search Transaction ID, Name, or Bank..." 
                       value={searchTerm}
                       onChange={(e) => setSearchTerm(e.target.value)}
                       className="w-full bg-bg-main border border-border-dim rounded-md pl-10 pr-4 py-2 text-xs focus:border-brand-primary outline-none"
                     />
                   </div>
                   <button className="p-2 border border-border-dim rounded-md hover:border-brand-primary transition-colors text-text-secondary">
                      <Filter size={16} />
                   </button>
                </div>
                <div className="flex items-center space-x-3">
                   <button onClick={fetchAdminData} className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors flex items-center space-x-2">
                      <RefreshCcw size={12} className={isProcessing ? 'animate-spin' : ''} />
                      <span>Refresh</span>
                   </button>
                   <button className="px-3 py-2 bg-white text-black text-[10px] font-bold uppercase tracking-widest rounded flex items-center space-x-2">
                      <Download size={12} />
                      <span>Export CSV</span>
                   </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-bg-sidebar/50 text-text-secondary font-bold border-b border-border-dim">
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Request Details</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Amount</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Destination</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Risk Level</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Status</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dim">
                    {withdrawals.filter(w => 
                      w.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      w.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      w.bank_name.toLowerCase().includes(searchTerm.toLowerCase())
                    ).map((w) => (
                      <tr key={w.id} className="hover:bg-bg-sidebar/20 transition-all group">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-text-value text-sm">{w.userName}</span>
                            <span className="text-[9px] mono text-text-secondary mt-0.5">{w.id} • {new Date(w.timestamp).toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-bold text-text-value text-sm">
                           ${w.amount.toLocaleString()}
                           <div className="text-[9px] font-normal opacity-50 mt-0.5">≈ ₦{(w.amount * 1530).toLocaleString()}</div>
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex flex-col">
                              <span className="font-bold text-text-secondary uppercase text-[10px] tracking-wide">{w.bank_name}</span>
                              <span className="text-[9px] mono text-text-secondary mt-0.5">{w.account_number}</span>
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <div className={`px-2 py-0.5 rounded text-[9px] font-bold w-fit border ${w.riskScore === 'HIGH' ? 'text-red-500 bg-red-500/10 border-red-500/20' : w.riskScore === 'MEDIUM' ? 'text-orange-400 bg-orange-400/10 border-orange-400/20' : 'text-brand-success bg-brand-success/10 border-brand-success/20'}`}>
                              {w.riskScore}
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <div className={`px-2 py-0.5 rounded text-[9px] font-bold w-fit border uppercase tracking-widest ${getStatusColor(w.status)}`}>
                             {w.status.replace(/_/g, ' ')}
                           </div>
                           {w.adminAssigned && <div className="text-[8px] text-text-secondary mt-1 font-bold">Assigned: {w.adminAssigned}</div>}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                             {(w.status === 'PENDING' || w.status === 'UNDER_REVIEW') && (
                               <>
                                 <button 
                                   onClick={() => setSelectedItem(w)} 
                                   className="p-1.5 bg-brand-primary/10 text-brand-primary rounded border border-brand-primary/20 hover:bg-brand-primary hover:text-white transition-all shadow-sm"
                                  >
                                    <ShieldCheck size={14} />
                                 </button>
                                 <button 
                                   onClick={() => handleWithdrawalAction(w.id, 'reject')}
                                   className="p-1.5 bg-red-500/10 text-red-500 rounded border border-red-500/20 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                  >
                                    <XCircle size={14} />
                                 </button>
                               </>
                             )}
                             <button className="p-1.5 bg-bg-main text-text-secondary rounded border border-border-dim hover:text-white transition-all">
                                <MoreVertical size={14} />
                             </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {adminTab === 'deposits' && (
             <motion.div key="deposits" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden">
                <div className="p-6 bg-bg-card/30 border-b border-border-dim flex justify-between">
                   <h3 className="text-sm font-bold uppercase tracking-widest text-white">Deposit Inflow Terminal</h3>
                   <div className="flex items-center space-x-4">
                      <span className="text-[10px] font-bold text-brand-success uppercase">Node: Paystack-Live</span>
                      <div className="w-2 h-2 rounded-full bg-brand-success animate-pulse" />
                   </div>
                </div>
                <div className="p-12 text-center space-y-6 opacity-40">
                   <div className="flex justify-center"><Download size={48} className="text-brand-primary" /></div>
                   <div>
                      <p className="text-sm font-bold uppercase tracking-[0.2em] mb-2">Awaiting Inbound Transactions</p>
                      <p className="text-[10px] max-w-xs mx-auto font-medium">Deposit settlement logs are fetched directly from the Paystack API Node. All manual bypasses are logged in the Audit Trail.</p>
                   </div>
                </div>
             </motion.div>
          )}

          {adminTab === 'support' && (
             <motion.div key="support" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                   <div className="card p-6 bg-brand-primary/5 border-brand-primary/20">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-brand-primary mb-4">Support Summary</h4>
                      <div className="space-y-4">
                         <div className="flex justify-between items-center"><span className="text-[10px] uppercase font-bold text-text-secondary">Open Tickets</span><span className="font-bold">12</span></div>
                         <div className="flex justify-between items-center"><span className="text-[10px] uppercase font-bold text-text-secondary">Avg Resolution</span><span className="font-bold">4.2h</span></div>
                      </div>
                   </div>
                   <div className="card p-6">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-4">Escalation Status</h4>
                      <div className="space-y-2">
                         <div className="w-full bg-bg-main h-2 rounded-full overflow-hidden border border-border-dim">
                            <div className="w-1/3 h-full bg-red-400" />
                         </div>
                         <p className="text-[8px] text-text-secondary font-bold uppercase">4 Requests escalated to Compliance</p>
                      </div>
                   </div>
                </div>
                <div className="md:col-span-2 card p-8 opacity-50 italic text-center text-xs flex items-center justify-center min-h-[400px]">
                   <div className="space-y-4">
                      <FileSearch size={32} className="mx-auto" />
                      <p className="uppercase tracking-widest font-bold">Select a user ticket to load communication logs</p>
                   </div>
                </div>
             </motion.div>
          )}

          {adminTab === 'users' && (
            <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden">
               <div className="p-6 border-b border-border-dim bg-bg-card/30 flex justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                    <input 
                      type="text" 
                      placeholder="Search Email, Name, or Wallet ID..." 
                      className="w-full bg-bg-main border border-border-dim rounded-md pl-10 pr-4 py-2 text-xs focus:border-brand-primary outline-none"
                    />
                  </div>
                  <div className="flex items-center space-x-3">
                     <button className="px-3 py-2 bg-brand-primary/10 text-brand-primary text-[10px] font-bold uppercase tracking-widest rounded border border-brand-primary/20">
                        Add New User
                     </button>
                  </div>
               </div>
               <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-bg-sidebar/50 text-text-secondary font-bold border-b border-border-dim">
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">User Profile</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Wallet Health</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">KYC Status</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest">Status</th>
                      <th className="px-6 py-4 uppercase text-[9px] tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dim">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-bg-sidebar/20 transition-all group">
                         <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                               <div className="w-8 h-8 rounded bg-bg-main border border-border-dim flex items-center justify-center font-bold text-brand-primary">
                                  {u.name.charAt(0)}
                               </div>
                               <div className="flex flex-col">
                                  <span className="font-bold text-text-value text-sm">{u.name}</span>
                                  <span className="text-[10px] text-text-secondary">{u.email}</span>
                               </div>
                            </div>
                         </td>
                         <td className="px-6 py-4">
                            <div className="flex flex-col">
                               <span className="font-bold text-brand-success text-sm">${u.walletBalance.toLocaleString()}</span>
                               <span className="text-[8px] text-text-secondary font-bold uppercase tracking-widest mt-1">Total Payouts: ${u.totalWithdrawals.toLocaleString()}</span>
                            </div>
                         </td>
                         <td className="px-6 py-4">
                            <div className={`px-2 py-0.5 rounded text-[9px] font-bold w-fit border uppercase tracking-widest ${getStatusColor(u.kycStatus)}`}>
                               {u.kycStatus}
                            </div>
                         </td>
                         <td className="px-6 py-4">
                            <div className={`px-2 py-0.5 rounded text-[9px] font-bold w-fit border uppercase tracking-widest ${getStatusColor(u.status)}`}>
                               {u.status}
                            </div>
                         </td>
                         <td className="px-6 py-4 text-right">
                           <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleUserAction(u.id, u.status === 'FROZEN' ? 'activate' : 'freeze')} className="p-1.5 bg-bg-main border border-border-dim rounded hover:text-brand-primary">
                                 {u.status === 'FROZEN' ? <UserCheck size={14} /> : <Lock size={14} />}
                              </button>
                              <button onClick={() => handleUserAction(u.id, 'verify')} className="p-1.5 bg-bg-main border border-border-dim rounded hover:text-brand-success">
                                 <ShieldCheck size={14} />
                              </button>
                           </div>
                         </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
               </div>
            </motion.div>
          )}

          {adminTab === 'audit' && (
            <motion.div key="audit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden">
               <div className="bg-[#020202] p-8 space-y-4 font-mono text-[11px] overflow-x-hidden min-h-[500px]">
                  {auditLogs.length === 0 && <p className="text-text-secondary text-center py-20 italic opacity-40">System audit trail is clean. No actions recorded in buffer.</p>}
                  {auditLogs.map((log) => (
                    <div key={log.id} className="flex space-x-4 border-l border-border-dim/20 pl-4 py-2 hover:bg-white/5 transition-all rounded">
                       <span className="text-text-secondary opacity-30 whitespace-nowrap">[{new Date(log.timestamp).toISOString()}]</span>
                       <span className="text-brand-primary font-bold">@{log.adminName}</span>
                       <span className="text-brand-info uppercase font-bold tracking-widest">[{log.action}]</span>
                       <span className="text-white/80">{log.details}</span>
                       <span className="flex-1 text-right text-text-secondary opacity-20">{log.ip}</span>
                    </div>
                  ))}
               </div>
            </motion.div>
          )}
          
          {adminTab === 'fraud' && (
             <motion.div key="fraud" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="p-8 bg-red-500/5 border border-red-500/20 rounded-2xl">
                   <div className="flex items-center space-x-4 mb-6">
                      <div className="p-3 bg-red-500 rounded-lg text-white">
                         <ShieldAlert size={28} />
                      </div>
                      <div>
                         <h3 className="text-lg font-bold text-red-500 uppercase tracking-widest">Threat Matrix Active</h3>
                         <p className="text-xs text-text-secondary font-medium tracking-wide">Real-time anomaly detection engine monitoring all withdrawal nodes.</p>
                      </div>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                      <FraudAlertBox title="Duplicate Bank Links" count="3 Users" level="High Risk" trend="Matching 0122...44" />
                      <FraudAlertBox title="Rapid Withdrawal Pattern" count="5 Requests" level="Medium Risk" trend="&lt; 2m intervals" />
                      <FraudAlertBox title="IP/Device Anomalies" count="12 Sessions" level="Medium Risk" trend="Cloud Exit Nodes" />
                   </div>
                </div>

                <div className="card p-6">
                   <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary mb-6">Suspicious User Entities</h3>
                   <table className="w-full text-left text-xs">
                      <thead>
                         <tr className="text-text-secondary border-b border-border-dim font-bold">
                            <th className="pb-4 uppercase text-[9px] tracking-widest">Entity</th>
                            <th className="pb-4 uppercase text-[9px] tracking-widest">Risk Score</th>
                            <th className="pb-4 uppercase text-[9px] tracking-widest">Violation Path</th>
                            <th className="pb-4 uppercase text-[9px] tracking-widest text-right">Rapid Action</th>
                         </tr>
                      </thead>
                      <tbody>
                         {users.filter(u => u.riskScore !== 'LOW').map(u => (
                            <tr key={u.id}>
                               <td className="py-4 font-bold text-text-value">{u.name}</td>
                               <td className="py-4">
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${u.riskScore === 'HIGH' ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'bg-orange-400/20 text-orange-400 border-orange-400/30'}`}>
                                     {u.riskScore} RISK
                                  </span>
                               </td>
                               <td className="py-4">
                                  <div className="flex flex-wrap gap-2">
                                     {u.fraudFlags.map((f: string) => (
                                        <span key={f} className="text-[8px] bg-bg-sidebar border border-border-dim px-2 py-0.5 rounded text-text-secondary font-bold uppercase">{f}</span>
                                     ))}
                                  </div>
                               </td>
                               <td className="py-4 text-right">
                                  <button onClick={() => handleUserAction(u.id, 'freeze')} className="px-3 py-1 bg-red-500 text-white text-[9px] font-bold uppercase rounded">Freeze Node</button>
                               </td>
                            </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
             </motion.div>
          )}

          {adminTab === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto space-y-8">
               <div className="card p-8">
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] mb-8 border-l-4 border-brand-primary pl-4">Administrative Protocol Config</h3>
                  <div className="space-y-6">
                     <ConfigInput label="Min Withdrawal (USD)" value="$10.00" desc="Minimum allowed request per transaction cycle." />
                     <ConfigInput label="Max Withdrawal (USD)" value="$5,000.00" desc="Dual-approval required for transfers above $2,500." />
                     <ConfigInput label="Withdrawal Fee (%)" value="0.5%" desc="Processor & Settlement coverage charge." />
                     <ConfigInput label="Fraud Lock Threshold" value="$1,000.00" desc="Auto-freeze account if unusual debit exceeds this." />
                  </div>
                  <div className="mt-10 pt-6 border-t border-border-dim flex justify-end">
                     <button className="px-8 py-3 bg-brand-primary text-white font-bold text-xs uppercase tracking-widest rounded shadow-xl shadow-brand-primary/20">Authorize Changes</button>
                  </div>
               </div>

               <div className="card p-8 bg-black/40">
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] mb-6 flex items-center space-x-2 text-brand-info">
                     <CheckCircle2 size={16} />
                     <span>System Integrity Sync</span>
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed mb-6">Forces a global state reconciliation across all gateway nodes. Use only after major network maintenance.</p>
                  <button className="flex items-center space-x-2 text-[10px] font-bold text-brand-info uppercase tracking-widest hover:brightness-125">
                     <RefreshCcw size={14} />
                     <span>Re-sync All Payout Nodes</span>
                  </button>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Withdrawal Action Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div onClick={() => setSelectedItem(null)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative bg-bg-card border border-border-dim w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
             <div className="p-8 border-b border-border-dim bg-bg-sidebar/50">
                <div className="flex justify-between items-start mb-6">
                   <div>
                      <h2 className="text-lg font-bold text-white uppercase tracking-widest">Manual Review Required</h2>
                      <p className="text-[10px] text-text-secondary font-medium tracking-widest mt-1 uppercase">Request: {selectedItem.id} / KYC: {users.find(u => u.id === selectedItem.userId)?.kycStatus}</p>
                   </div>
                   <div className={`px-3 py-1 rounded text-[10px] font-bold border ${selectedItem.riskScore === 'HIGH' ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'bg-brand-success/20 text-brand-success border-brand-success/30'}`}>
                      {selectedItem.riskScore} RISK
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-1">
                      <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest">Payout Amount</p>
                      <p className="text-xl font-bold text-white font-mono">${selectedItem.amount.toLocaleString()}</p>
                   </div>
                   <div className="space-y-1">
                      <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest">Recipient Bank</p>
                      <p className="text-sm font-bold text-text-value">{selectedItem.bank_name}</p>
                      <p className="text-[10px] mono text-text-secondary">{selectedItem.account_number}</p>
                   </div>
                </div>
             </div>

             <div className="p-8 space-y-6">
                <div>
                   <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest block mb-2">Review Summary / Internal Note</label>
                   <textarea 
                     className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs text-white min-h-[100px] outline-none focus:border-brand-primary"
                     placeholder="Add verification notes, bank reference IDs, or rejection reason..."
                   />
                </div>

                <div className="flex space-x-3">
                   <button 
                     onClick={() => handleWithdrawalAction(selectedItem.id, 'approve')}
                     disabled={isProcessing}
                     className="flex-1 py-3 bg-brand-primary text-white text-[10px] font-bold uppercase tracking-widest rounded shadow-lg shadow-brand-primary/20 flex items-center justify-center space-x-2"
                   >
                      <CheckCircle2 size={14} />
                      <span>{isProcessing ? 'Authorizing...' : 'Approve Request'}</span>
                   </button>
                   <button 
                     onClick={() => handleWithdrawalAction(selectedItem.id, 'pay')}
                     disabled={isProcessing}
                     className="flex-1 py-3 bg-brand-success text-white text-[10px] font-bold uppercase tracking-widest rounded shadow-lg shadow-brand-success/20 flex items-center justify-center space-x-2"
                   >
                      <Banknote size={14} />
                      <span>Mark as Paid</span>
                   </button>
                </div>
                <div className="flex space-x-3">
                   <button 
                     onClick={() => handleWithdrawalAction(selectedItem.id, 'review')}
                     className="flex-1 py-2.5 bg-bg-main border border-border-dim text-[10px] font-bold uppercase tracking-widest rounded text-text-secondary hover:text-white"
                   >
                      Set Under Review
                   </button>
                   <button 
                     onClick={() => handleWithdrawalAction(selectedItem.id, 'reject')}
                     className="flex-1 py-2.5 bg-bg-main border border-red-500/30 text-[10px] font-bold uppercase tracking-widest rounded text-red-400 hover:bg-red-500 hover:text-white"
                   >
                      Reject Settlement
                   </button>
                </div>
             </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function AdminTab({ id, icon, label, active, onClick, count }: any) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center space-x-2 px-4 py-2 rounded-md text-[11px] font-bold uppercase tracking-widest transition-all relative ${active ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/30' : 'text-text-secondary hover:text-white'}`}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && count > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] w-4 h-4 rounded-full flex items-center justify-center p-2.5 shadow-lg animate-bounce">
           {count}
        </span>
      )}
    </button>
  );
}

function AdminStatCard({ title, value, icon, trend, highlight }: any) {
  return (
    <div className={`card p-6 flex flex-col justify-between border-l-4 ${highlight ? 'border-l-red-500 bg-red-500/5' : 'border-l-brand-primary'}`}>
       <div className="flex justify-between items-start mb-4">
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">{title}</span>
          <div className="p-2 bg-bg-main border border-border-dim rounded">{icon}</div>
       </div>
       <div>
          <h3 className="text-2xl font-bold text-white mb-2">{typeof value === 'number' ? value.toLocaleString() : value}</h3>
          <p className={`text-[9px] font-bold uppercase tracking-widest ${trend.includes('+') ? 'text-brand-success' : 'text-text-secondary opacity-60'}`}>{trend}</p>
       </div>
    </div>
  );
}

function AssetBar({ label, value, color }: any) {
  return (
    <div className="space-y-2">
       <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
          <span className="text-text-secondary">{label}</span>
          <span className="text-white">{value}%</span>
       </div>
       <div className="w-full bg-bg-main h-1.5 rounded-full overflow-hidden border border-border-dim">
          <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 1 }} className={`${color} h-full rounded-full shadow-[0_0_10px_rgba(255,255,255,0.1)]`} />
       </div>
    </div>
  );
}

function ConfigInput({ label, value, desc }: any) {
  return (
    <div className="flex items-center justify-between group">
       <div className="flex-1">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-primary group-hover:text-brand-primary transition-colors">{label}</h4>
          <p className="text-[9px] text-text-secondary mt-1">{desc}</p>
       </div>
       <div className="w-32">
          <input 
            type="text" 
            defaultValue={value}
            className="w-full bg-bg-main border border-border-dim rounded p-2 text-xs font-mono font-bold text-right outline-none focus:border-brand-primary"
          />
       </div>
    </div>
  );
}

function FraudAlertBox({ title, count, level, trend }: any) {
  return (
    <div className="p-4 bg-black/40 border border-border-dim rounded-xl space-y-3">
       <div className="flex justify-between items-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">{title}</span>
          <AlertTriangle size={14} className={level.includes('High') ? 'text-red-500' : 'text-orange-400'} />
       </div>
       <div className="flex justify-between items-end">
          <div>
             <p className="text-sm font-bold text-white">{count}</p>
             <p className={`text-[8px] font-bold uppercase tracking-widest mt-1 ${level.includes('High') ? 'text-red-500' : 'text-orange-400'}`}>{level}</p>
          </div>
          <span className="text-[8px] font-bold text-text-secondary opacity-40 uppercase tracking-widest">{trend}</span>
       </div>
    </div>
  );
}
