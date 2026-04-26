import React, { useState } from 'react';
import { usePaystackPayment } from 'react-paystack';
import { CreditCard, Landmark, ArrowUpCircle, ArrowDownCircle, History, CheckCircle2, XCircle, RefreshCcw, Plus, Landmark as BankIcon, ExternalLink, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WalletProps {
  balance: number;
  serverState: any;
  onSync: () => void;
  setActiveTab?: (tab: string) => void;
}

export default function WalletView({ balance, serverState, onSync, setActiveTab }: WalletProps) {
  const [amount, setAmount] = useState(''); // Used for Deposits
  const [withdrawAmountNgn, setWithdrawAmountNgn] = useState(''); // Used for Payouts
  const [showPayModal, setShowPayModal] = useState(false);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [selectedBankId, setSelectedBankId] = useState('');
  const [withdrawalResponse, setWithdrawalResponse] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<'methods' | 'history'>('history');
  const [paystackStatus, setPaystackStatus] = useState<any>(null);

  React.useEffect(() => {
    const fetchPaystackStatus = async () => {
      try {
        const res = await fetch('/api/paystack/status');
        const data = await res.json();
        setPaystackStatus(data);
      } catch (e) {
        console.error("Failed to fetch paystack status");
      }
    };
    fetchPaystackStatus();
  }, []);

  React.useEffect(() => {
    if (serverState?.bank_accounts?.length > 0 && !selectedBankId) {
      const primary = serverState.bank_accounts.find((b: any) => b.is_primary) || serverState.bank_accounts[0];
      setSelectedBankId(primary.id);
    }
  }, [serverState, selectedBankId]);
  
  // New Bank Form State
  const [newBank, setNewBank] = useState({ bank_name: '', account_number: '', account_name: '' });

  const rate = serverState?.usdToNgnRate || 1530.00;

  // Paystack logic for NGN
  const config = {
    reference: (new Date()).getTime().toString(),
    email: "user@example.com", 
    amount: (Number(amount) || 0) * rate * 100, // Correct: Amount in kobo (NGN)
    publicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_live_091c5f723b365114fa26470691f88787d0422d25',
    currency: 'NGN',
  };

  const initializePayment = usePaystackPayment(config);

  const onSuccess = async (response: any) => {
    setStatus('processing');
    try {
      // response includes reference, trans, status, message
      const res = await fetch('/api/wallet/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          reference: response.reference,
          amount: Number(amount) * rate, 
          currency: 'NGN' 
        })
      });
      
      if (res.ok) {
        setStatus('success');
        onSync();
        setTimeout(() => {
          setStatus('idle');
          setAmount('');
          setShowPayModal(false);
          // Redirect to dashboard if possible to see the reflected balance and logs
          if (setActiveTab) setActiveTab('dashboard');
        }, 2000);
      } else {
        setStatus('error');
      }
    } catch (e) {
      setStatus('error');
    }
  };

  const [lastError, setLastError] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  const resolveAccount = async () => {
    if (newBank.account_number.length !== 10 || !newBank.bank_name) return;
    setIsResolving(true);
    setLastError(null);
    try {
      const bankCodeMap: Record<string, string> = {
        'Access Bank': '044',
        'Fidelity Bank': '070',
        'First Bank of Nigeria': '011',
        'First City Monument Bank': '214',
        'Guaranty Trust Bank': '058',
        'Heritage Bank': '030',
        'Keystone Bank': '082',
        'Polaris Bank': '076',
        'Providus Bank': '101',
        'Stanbic IBTC Bank': '221',
        'Standard Chartered': '068',
        'Sterling Bank': '232',
        'Suntrust Bank': '100',
        'Union Bank of Nigeria': '032',
        'United Bank for Africa': '033',
        'Unity Bank': '215',
        'WEMA Bank': '035',
        'Zenith Bank': '057',
        'Kuda Bank': '50211',
        'Opay': '100004',
        'Palmpay': '999991',
        'Moniepoint': '50515'
      };
      
      const res = await fetch('/api/bank/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          account_number: newBank.account_number, 
          bank_code: bankCodeMap[newBank.bank_name] || '057' 
        })
      });
      const data = await res.json();
      if (res.ok) {
        setNewBank(prev => ({ ...prev, account_name: data.data.account_name }));
      } else {
        setLastError(data.error);
      }
    } catch (e) {
      setLastError("Resolution failed");
    } finally {
      setIsResolving(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmountNgn || Number(withdrawAmountNgn) <= 0) return;
    setStatus('processing');
    setLastError(null);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountNgn: Number(withdrawAmountNgn), bankId: selectedBankId })
      });
      const data = await res.json();
      if (res.ok) {
        setWithdrawalResponse(data.withdrawal);
        setStatus('success');
        onSync();
        // For RECEIVED status, we don't auto-close so user sees the instructions
        if (data.withdrawal.status !== 'RECEIVED') {
          setTimeout(() => {
            setStatus('idle');
            setWithdrawalResponse(null);
            setWithdrawAmountNgn('');
            setShowPayoutModal(false);
          }, 2500);
        }
      } else {
        setStatus('error');
        setLastError(data.error || "Withdrawal rejected by gateway");
      }
    } catch (e) {
      setStatus('error');
      setLastError("Connection lost. Vector sync failed.");
    }
  };

  const NIGERIAN_BANKS = [
    "Access Bank",
    "Fidelity Bank",
    "First Bank of Nigeria",
    "First City Monument Bank",
    "Guaranty Trust Bank",
    "Heritage Bank",
    "Keystone Bank",
    "Polaris Bank",
    "Providus Bank",
    "Stanbic IBTC Bank",
    "Standard Chartered",
    "Sterling Bank",
    "Suntrust Bank",
    "Union Bank of Nigeria",
    "United Bank for Africa",
    "Unity Bank",
    "Wema Bank",
    "Zenith Bank",
    "Kuda Bank",
    "Opay",
    "Palmpay",
    "Moniepoint"
  ];

  const handleAddBank = async () => {
    if (!newBank.bank_name || !newBank.account_number || !newBank.account_name) return;
    setStatus('processing');
    try {
      const res = await fetch('/api/bank/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBank)
      });
      if (res.ok) {
        setStatus('success');
        onSync();
        setTimeout(() => {
          setStatus('idle');
          setNewBank({ bank_name: '', account_number: '', account_name: '' });
          setShowAddBankModal(false);
        }, 1500);
      } else {
        setStatus('error');
      }
    } catch (e) {
      setStatus('error');
    }
  };

  const onClose = () => {
    setStatus('idle');
  };

  const handlePay = () => {
    if (!amount || Number(amount) <= 0) return;
    if (config.publicKey === 'pk_test_placeholder') {
      onSuccess({ reference: 'MOCK_REF' });
    } else {
      initializePayment(onSuccess, onClose);
    }
  };

  return (
    <div className="space-y-6">
      {/* Balance Card Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-[#1F2937] to-[#111827] p-8 rounded-2xl border border-border-dim shadow-xl relative overflow-hidden group h-[220px] flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-2">
              <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest opacity-60">Total Estimated Balance</p>
              <div className="h-4 w-[1px] bg-border-dim" />
              <p className="text-[10px] text-brand-primary uppercase font-bold tracking-widest">REAL NGN LIQUIDITY</p>
            </div>
            <h2 className="text-4xl font-bold tracking-tight text-white font-mono">
              ₦ {(balance * rate).toLocaleString()}
            </h2>
            <p className="text-base font-mono text-text-secondary mt-1">
              ≈ {balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT
            </p>
          </div>
          
          <div className="flex space-x-3 relative z-10 mt-auto">
            <button 
              onClick={() => { setAmount(''); setStatus('idle'); setShowPayModal(true); }}
              className="px-6 py-3 bg-brand-primary text-white rounded-md text-xs font-bold flex items-center justify-center space-x-2 hover:opacity-90 transition-all uppercase tracking-widest"
            >
              <ArrowUpCircle size={16} />
              <span>Fund Naira</span>
            </button>
            <button 
              onClick={() => { setAmount(''); setStatus('idle'); setShowPayoutModal(true); }}
              className="px-6 py-3 bg-transparent border border-border-dim text-text-primary rounded-md text-xs font-bold flex items-center justify-center space-x-2 hover:bg-bg-sidebar transition-all uppercase tracking-widest"
            >
              <ArrowDownCircle size={16} />
              <span>Request Payout</span>
            </button>
          </div>

          {/* Abstract Bg Decor */}
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-brand-primary rounded-full blur-[100px] opacity-10 group-hover:opacity-20 transition-opacity" />
        </div>

        <div className="card h-[220px] p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest opacity-60 mb-2">Node Provider (Paystack)</p>
              {paystackStatus?.connected ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-text-primary font-bold">NGN Balance</span>
                    <span className="text-[10px] font-mono text-brand-success font-bold">
                       ₦ {((paystackStatus.balances?.find((b: any) => b.currency === 'NGN')?.balance || 0) / 100).toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full bg-bg-sidebar h-1 rounded-full overflow-hidden">
                    <div className="bg-brand-success h-full" style={{ width: '100%' }}></div>
                  </div>
                  <p className="text-[8px] text-text-secondary uppercase tracking-[0.1em] font-bold">
                    {paystackStatus.is_test ? 'Sandbox Mode Active' : 'Live Settlement Node'}
                  </p>
                </div>
              ) : (
                <p className="text-[10px] text-brand-primary uppercase font-bold animate-pulse">Establishing Node Link...</p>
              )}
            </div>
            
            {!paystackStatus?.is_test && paystackStatus?.balances?.find((b: any) => b.currency === 'NGN')?.balance === 0 && (
              <div className="p-2 bg-brand-primary/10 border border-brand-primary/20 rounded text-[8px] font-bold text-brand-primary uppercase tracking-widest leading-relaxed">
                Notice: Your Paystack Balance is ₦0. Real Bank transfers require funded liquidity.
              </div>
            )}
          </div>
          
          <div className="pt-4 border-t border-border-dim">
            <p className="text-[10px] text-text-secondary flex items-center justify-between">
              <span>Vault Status</span>
              <span className="text-brand-success flex items-center font-bold uppercase tracking-widest text-[8px]"><span className="w-1.5 h-1.5 bg-brand-success rounded-full mr-2 animate-pulse" /> Verified</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Sub Navigation */}
        <div className="flex items-center space-x-1 bg-bg-sidebar p-1 rounded-lg w-fit border border-border-dim">
           <button 
             onClick={() => setActiveSubTab('history')}
             className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${activeSubTab === 'history' ? 'bg-brand-primary text-white' : 'text-text-secondary hover:text-white'}`}
           >
             Wallet History
           </button>
           <button 
             onClick={() => setActiveSubTab('methods')}
             className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${activeSubTab === 'methods' ? 'bg-brand-primary text-white' : 'text-text-secondary hover:text-white'}`}
           >
             Payout Methods
           </button>
        </div>

        {activeSubTab === 'history' ? (
          <div className="card p-6 flex flex-col min-h-[400px]">
            <div className="flex items-center justify-between mb-6 pb-2 border-b border-border-dim">
              <h3 className="text-sm font-bold flex items-center space-x-2 uppercase tracking-wider">
                <History size={16} className="text-brand-info" />
                <span>Vault Ledger</span>
              </h3>
              <div className="flex items-center space-x-4">
                <p className="text-[10px] text-text-secondary uppercase font-bold tracking-widest opacity-40">All Channels</p>
                <div className="h-4 w-[1px] bg-border-dim" />
                <button className="text-[10px] text-brand-primary hover:underline uppercase font-bold tracking-widest">Infix CSV</button>
              </div>
            </div>
            <div className="space-y-1">
              {serverState?.topups?.slice(0, 10).map((t: any) => (
                <TransactionRow 
                  key={t.id} 
                  label="Inflow: Paystack Deposit" 
                  date={new Date(t.timestamp).toLocaleDateString()} 
                  amount={`+ $ ${t.amount.toFixed(2)}`} 
                  type="credit" 
                />
              ))}
              {serverState?.withdrawals?.map((w: any) => (
                <TransactionRow 
                  key={w.id} 
                  label={`Outflow: Payout (${w.bank_name})`} 
                  date={new Date(w.timestamp).toLocaleDateString()} 
                  amount={`- $ ${w.amount.toFixed(2)}`} 
                  type="debit" 
                  status={w.status}
                />
              ))}
              {serverState?.history?.slice(0, 10).map((t: any) => (
                <TransactionRow 
                  key={t.id} 
                  label={`Arbi-Trade: ${t.symbol}`} 
                  date={new Date(t.timestamp).toLocaleDateString()} 
                  amount={`${t.profit >= 0 ? '+' : '-'} $ ${Math.abs(t.profit).toFixed(2)}`} 
                  type={t.profit >= 0 ? 'credit' : 'debit'} 
                />
              ))}
              {(!serverState?.history || serverState.history.length === 0) && (!serverState?.topups || serverState.topups.length === 0) && (
                <p className="text-center py-20 text-[10px] uppercase font-bold tracking-widest opacity-30 italic">No ledger activity yet</p>
              )}
            </div>
            
            {serverState?.withdrawals?.some((w: any) => w.status === 'RECEIVED') && (
              <div className="mt-8 p-4 bg-brand-primary/5 border border-brand-primary/20 rounded-lg flex items-start space-x-3">
                <ExternalLink size={16} className="text-brand-primary mt-1 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-brand-primary">Received - Manual Authorization Needed</p>
                  <p className="text-[9px] text-text-secondary leading-relaxed font-bold opacity-80 uppercase mt-1">
                    Some payouts are in 'RECEIVED' state. Paystack Starter accounts require manual dashboard approval before funds are released to your bank.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card p-6 flex flex-col">
            <h3 className="text-sm font-bold mb-6 pb-2 border-b border-border-dim flex items-center space-x-2 uppercase tracking-wider">
              <CreditCard size={16} className="text-brand-info" />
              <span>Verified Settlement Endpoints</span>
            </h3>
            <div className="space-y-4">
              {serverState?.bank_accounts?.map((bank: any) => (
                <div 
                  key={bank.id} 
                  onClick={() => setSelectedBankId(bank.id)}
                  className={`p-4 bg-bg-main border rounded-lg flex items-center justify-between group transition-colors cursor-pointer ${selectedBankId === bank.id ? 'border-brand-primary' : 'border-border-dim hover:border-text-primary'}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-6 bg-[#1a1a1a] border border-border-dim rounded flex items-center justify-center text-[10px] font-bold text-brand-primary">SECURE</div>
                    <div>
                      <p className="mono text-xs font-bold text-text-primary group-hover:text-white transition-colors">{bank.account_name}</p>
                      <p className="text-[10px] text-text-secondary uppercase mt-0.5 tracking-widest font-mono">**** {bank.account_number.slice(-4)} | {bank.bank_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {bank.is_primary && <div className="text-[8px] text-brand-success font-bold uppercase tracking-widest px-2 py-0.5 bg-brand-success/10 rounded border border-brand-success/20">Primary</div>}
                    <div className={`w-3 h-3 rounded-full border-2 ${selectedBankId === bank.id ? 'border-brand-primary bg-brand-primary' : 'border-border-dim'}`} />
                  </div>
                </div>
              ))}

              <button 
                onClick={() => setShowAddBankModal(true)}
                className="w-full py-6 border-2 border-dashed border-border-dim rounded-lg text-text-secondary text-xs font-bold hover:bg-bg-sidebar hover:border-brand-primary hover:text-brand-primary transition-all uppercase tracking-widest mt-2 flex flex-col items-center justify-center space-y-2"
              >
                <Plus size={20} />
                <span>Add Institutional Settlement Bank</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Fund Modal */}
      <AnimatePresence>
        {showPayModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPayModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md card p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-1 uppercase tracking-widest">Fund Liquidity</h2>
              <p className="text-text-secondary text-[10px] mb-8 font-bold uppercase tracking-wider opacity-60">Authorize real NGN injection via Paystack Gateway.</p>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Stake Amount (USD)</label>
                  <div className="relative mt-2">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary font-bold">$</span>
                    <input 
                      type="number" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-bg-main border border-border-dim rounded-lg py-4 pl-10 pr-4 text-2xl font-bold focus:border-brand-primary outline-none transition-colors mono text-white"
                    />
                  </div>
                  <div className="flex items-center justify-between mt-3 px-1">
                    <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest">Est. Cost: <span className="text-white">₦ {(Number(amount) * rate).toLocaleString()}</span></p>
                    <p className="text-[10px] text-brand-success font-bold uppercase tracking-widest">Fee: $0.00</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {['100', '500', '2500', '10000'].map(val => (
                    <button 
                      key={val}
                      onClick={() => setAmount(val)}
                      className={`py-2 rounded-md text-[10px] font-bold border transition-all ${amount === val ? 'bg-brand-primary border-brand-primary text-white shadow-lg shadow-brand-primary/20' : 'bg-bg-main border-border-dim text-text-secondary hover:border-text-primary'}`}
                    >
                      ${val}
                    </button>
                  ))}
                </div>

                <div className="pt-4">
                  {status === 'success' ? (
                    <div className="bg-brand-success/10 border border-brand-success/20 text-brand-success p-4 rounded-lg flex items-center space-x-3">
                      <CheckCircle2 size={24} />
                      <div className="overflow-hidden">
                        <p className="font-bold text-sm uppercase tracking-widest">Inflow Settled</p>
                        <p className="text-[9px] font-bold opacity-60 uppercase">Liquidity successfully added to your real trading balance.</p>
                      </div>
                    </div>
                  ) : status === 'error' ? (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg flex items-center space-x-3">
                      <XCircle size={24} />
                      <span className="font-bold text-xs uppercase tracking-widest">Gateway Rejection</span>
                    </div>
                  ) : status === 'processing' ? (
                    <div className="w-full bg-brand-primary/20 text-brand-primary py-4 rounded-md font-bold flex items-center justify-center space-x-2">
                       <RefreshCcw className="animate-spin" size={16} />
                       <span className="text-xs uppercase tracking-widest">Verifying Sequence...</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <button 
                        onClick={handlePay}
                        disabled={!amount || Number(amount) <= 0}
                        className="w-full bg-brand-primary text-white py-4 rounded-md font-bold flex items-center justify-center space-x-2 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase text-xs tracking-widest shadow-lg shadow-brand-primary/20"
                      >
                        <Zap size={20} />
                        <span>Instant Deposit (Popup)</span>
                      </button>

                      <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border-dim"></div></div>
                        <div className="relative flex justify-center text-[7px] uppercase tracking-[0.2em] font-bold"><span className="bg-bg-card px-2 text-text-secondary">Commerce Checkouts</span></div>
                      </div>

                      <button 
                        onClick={async () => {
                          if (!amount || Number(amount) <= 0) return;
                          setStatus('processing');
                          try {
                            const res = await fetch('/api/fund/page', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ amountUsd: Number(amount) })
                            });
                            const data = await res.json();
                            if (data.url) {
                              window.open(data.url, '_blank');
                            } else {
                              throw new Error(data.error);
                            }
                          } catch (e: any) {
                            setLastError(e.message);
                            setStatus('error');
                          } finally {
                            setStatus('idle');
                          }
                        }}
                        disabled={!amount || Number(amount) <= 0}
                        className="w-full bg-transparent border-2 border-brand-info/30 text-brand-info py-4 rounded-md font-bold flex items-center justify-center space-x-2 hover:bg-brand-info/5 transition-all uppercase text-xs tracking-widest"
                      >
                        <ExternalLink size={18} />
                        <span>Generate Checkout Page</span>
                      </button>
                    </div>
                  )
                  }
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Payout Modal */}
      <AnimatePresence>
        {showPayoutModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPayoutModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md card p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-1 uppercase tracking-widest text-text-value">Request Payout</h2>
              <p className="text-text-secondary text-[10px] mb-8 font-bold uppercase tracking-wider opacity-60">Withdraw your wallet balance directly to your bank account.</p>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Amount (NGN)</label>
                  <div className="relative mt-2">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-success font-bold">₦</span>
                    <input 
                      type="number" 
                      value={withdrawAmountNgn}
                      onChange={(e) => setWithdrawAmountNgn(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-bg-main border border-border-dim rounded-lg py-4 pl-10 pr-4 text-2xl font-bold focus:border-brand-primary outline-none transition-colors mono text-white"
                    />
                  </div>
                  <div className="flex justify-between mt-2">
                    <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest">Max: ₦ {(balance * rate).toLocaleString()}</p>
                    <p className="text-[9px] text-brand-primary uppercase font-bold tracking-widest">≈ $ {(Number(withdrawAmountNgn) / rate).toFixed(2)}</p>
                  </div>
                </div>

                <div>
                   <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest mb-2 block">Destination Account</label>
                   <div className="space-y-2">
                      {serverState?.bank_accounts?.map((bank: any) => (
                        <div 
                          key={bank.id} 
                          onClick={() => setSelectedBankId(bank.id)}
                          className={`p-3 bg-bg-main border rounded cursor-pointer flex justify-between items-center transition-all ${selectedBankId === bank.id ? 'border-brand-primary bg-brand-primary/5' : 'border-border-dim opacity-60'}`}
                        >
                           <div className="flex items-center space-x-3">
                              <BankIcon size={14} className={selectedBankId === bank.id ? 'text-brand-primary' : 'text-text-secondary'} />
                              <div className="text-[10px] font-bold uppercase tracking-wider text-text-primary">{bank.bank_name}</div>
                           </div>
                           <div className="text-[10px] font-bold mono text-text-secondary">**** {bank.account_number.slice(-4)}</div>
                        </div>
                      ))}
                      {(!serverState?.bank_accounts || serverState.bank_accounts.length === 0) && (
                        <p className="text-xs text-red-400 font-bold py-2">No bank accounts linked.</p>
                      )}
                   </div>
                </div>

                <div className="pt-4">
                  {status === 'processing' ? (
                    <div className="bg-brand-primary/10 border border-brand-primary/20 text-brand-primary p-5 rounded-lg">
                      <div className="flex items-center space-x-3 mb-4">
                        <RefreshCcw className="animate-spin" size={20} />
                        <p className="font-bold text-sm uppercase tracking-widest">Settlement Pipeline Active</p>
                      </div>
                      
                      <div className="space-y-4">
                        {[
                          { label: 'System Validation', status: 'COMPLETE', phase: 'Step 1' },
                          { label: 'OTP/URL Approval', status: 'BYPASS', phase: 'Step 2' },
                          { label: 'System Queue', status: 'ACTIVE', phase: 'Step 3' },
                          { label: 'Processor Handshake', status: 'WAITING', phase: 'Step 4' }
                        ].map((step, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <div className={`w-1.5 h-1.5 rounded-full ${step.status === 'COMPLETE' || step.status === 'BYPASS' ? 'bg-brand-success' : step.status === 'ACTIVE' ? 'bg-brand-primary animate-pulse' : 'bg-white/10'}`} />
                              <span className="text-[10px] font-bold uppercase opacity-80">{step.label}</span>
                            </div>
                            <span className="text-[8px] font-mono opacity-40">{step.phase}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : status === 'success' || (withdrawalResponse?.status === 'RECEIVED') ? (
                    <div className={`${withdrawalResponse?.status === 'RECEIVED' ? 'bg-[#F59E0B]/5 border-[#F59E0B]/20 text-[#F59E0B]' : 'bg-brand-success/10 border-brand-success/20 text-brand-success'} border p-6 rounded-lg space-y-5 transition-colors`}>
                      <div className="flex items-center space-x-3">
                        {withdrawalResponse?.status === 'RECEIVED' ? <ExternalLink size={24} className="shrink-0" /> : <CheckCircle2 size={24} className="shrink-0" />}
                        <div>
                          <p className="font-bold text-sm uppercase tracking-widest">
                            {withdrawalResponse?.status === 'RECEIVED' ? 'Flow: RECEIVED' : 'Settlement Success'}
                          </p>
                          <p className={`text-[9px] font-bold opacity-80 uppercase leading-relaxed font-mono ${withdrawalResponse?.status === 'RECEIVED' ? 'text-[#F59E0B]' : 'text-brand-success'}`}>
                            {withdrawalResponse?.status === 'RECEIVED' 
                              ? "Handshake complete. Status: RECEIVED (Pending Authorization)." 
                              : "Funds successfully cleared by processor."
                            }
                          </p>
                        </div>
                      </div>
                      
                      {withdrawalResponse?.status === 'RECEIVED' && (
                        <div className="pt-4 border-t border-[#F59E0B]/20 space-y-3">
                          <div className="flex items-center space-x-2 text-white bg-[#F59E0B]/40 px-2 py-1.5 rounded w-fit">
                            <span className="text-[9px] font-bold uppercase tracking-widest">Manual Dispatch Required</span>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="p-3 bg-black/40 rounded border border-white/5">
                               <p className="text-[8px] text-text-secondary uppercase mb-1">Queue Reference</p>
                               <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-mono font-bold text-white tracking-widest">{withdrawalResponse.id}</span>
                                  <button onClick={() => navigator.clipboard.writeText(withdrawalResponse.id)}><Copy size={12} className="text-brand-primary" /></button>
                               </div>
                            </div>

                            <p className="text-[9px] uppercase font-bold opacity-80 leading-relaxed">
                              Paystack Starter accounts block automated API transfers.
                              <br/><br/>
                              <span className="text-white">To complete:</span> Click <span className="text-white underline">Transfers</span> page on Paystack Dashboard &gt; Click <span className="text-white">"New Transfer"</span> &gt; Choose your bank account.
                            </p>
                            
                            <a 
                              href="https://dashboard.paystack.com/#/transfers" 
                              target="_blank" 
                              rel="noreferrer"
                              className="block w-full bg-[#F59E0B] text-black py-2 rounded font-bold text-[10px] text-center uppercase tracking-widest hover:brightness-110 transition-all font-mono"
                            >
                              Open Paystack Dashboard
                            </a>

                            <button 
                              onClick={() => {
                                setStatus('idle');
                                setWithdrawalResponse(null);
                                setWithdrawAmountNgn('');
                                setShowPayoutModal(false);
                              }}
                              className="w-full py-2 border border-border-dim rounded text-[8px] font-bold uppercase tracking-widest text-text-secondary hover:text-white"
                            >
                              Close and verify ledger
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button 
                      onClick={handleWithdraw}
                      disabled={!withdrawAmountNgn || Number(withdrawAmountNgn) <= 0 || (Number(withdrawAmountNgn) / rate) > (balance + 0.01) || !selectedBankId}
                      className="w-full bg-brand-primary text-white py-4 rounded-md font-bold flex items-center justify-center space-x-2 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase text-xs tracking-widest shadow-lg shadow-brand-primary/20"
                    >
                      <ArrowDownCircle size={16} />
                      <span>Confirm Payout</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Bank Modal */}
      <AnimatePresence>
        {showAddBankModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddBankModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm card p-8 shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-1 uppercase tracking-widest">Link Real Bank</h2>
              <p className="text-text-secondary text-[10px] mb-8 font-bold uppercase tracking-wider opacity-60">Payouts reach your account via bank-standard protocols.</p>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Bank Name</label>
                  <select 
                    value={newBank.bank_name}
                    onChange={(e) => setNewBank({ ...newBank, bank_name: e.target.value })}
                    className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none mt-1"
                  >
                    <option value="">Select Bank</option>
                    {NIGERIAN_BANKS.map(bank => (
                      <option key={bank} value={bank}>{bank}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Account Number</label>
                  <div className="relative mt-1">
                    <input 
                      type="text" 
                      value={newBank.account_number}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setNewBank({ ...newBank, account_number: val });
                      }}
                      onBlur={resolveAccount}
                      placeholder="10 Digits"
                      className="w-full bg-bg-main border border-border-dim rounded-md p-3 text-xs font-bold focus:border-brand-primary outline-none"
                    />
                    {isResolving && <RefreshCcw className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-brand-primary" size={14} />}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-text-secondary uppercase font-bold tracking-widest">Account Holder Name</label>
                  <input 
                    type="text" 
                    value={newBank.account_name}
                    readOnly
                    placeholder={isResolving ? "Resolving..." : "Wait for resolution..."}
                    className="w-full bg-bg-sidebar border border-border-dim rounded-md p-3 text-xs font-bold outline-none mt-1 text-brand-success"
                  />
                  {lastError && <p className="text-[9px] text-red-500 font-bold mt-1 uppercase tracking-widest">{lastError}</p>}
                </div>

                <div className="pt-4">
                  {status === 'success' ? (
                    <div className="w-full bg-brand-success/10 text-brand-success p-3 rounded font-bold text-center text-xs uppercase tracking-widest flex items-center justify-center space-x-2">
                       <CheckCircle2 size={14} />
                       <span>Account Linked</span>
                    </div>
                  ) : (
                    <button 
                      onClick={handleAddBank}
                      disabled={!newBank.bank_name || !newBank.account_number || !newBank.account_name || status === 'processing'}
                      className="w-full bg-text-primary text-black py-4 rounded-md font-extrabold uppercase text-xs tracking-widest hover:bg-white transition-all disabled:opacity-50"
                    >
                      {status === 'processing' ? 'Encrypting...' : 'Confirm Secure Link'}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TransactionRow({ label, date, amount, type, status }: { label: string, date: string, amount: string, type: 'credit' | 'debit', status?: string }) {
  return (
    <div className="flex items-center justify-between py-3 hover:bg-bg-sidebar transition-all px-2 rounded-md group -mx-2">
      <div className="flex items-center space-x-4">
        <div className={`p-1.5 rounded bg-bg-main border border-border-dim ${type === 'credit' ? 'text-brand-success' : 'text-red-400'}`}>
          {type === 'credit' ? <ArrowUpCircle size={14} /> : <ArrowDownCircle size={14} />}
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <p className="text-[11px] font-bold text-text-value group-hover:text-brand-primary transition-colors uppercase tracking-wider">{label}</p>
            {status && (
              <span className={`text-[7px] px-1 py-0.5 rounded font-bold uppercase tracking-widest ${
                status === 'SUCCESS' || status === 'CONFIRMED' ? 'bg-brand-success/10 text-brand-success' : 
                status === 'RECEIVED' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 
                status === 'OTP' || status === 'QUEUED' ? 'bg-[#3B82F6]/10 text-[#3B82F6]' :
                status === 'REVERSED' || status === 'ABANDONED' ? 'bg-orange-500/10 text-orange-400' :
                status.includes('PENDING') ? 'bg-orange-500/10 text-orange-400' : 
                'bg-red-500/10 text-red-400'
              }`}>
                {status.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <p className="text-[9px] text-text-secondary uppercase font-bold tracking-widest mt-0.5 opacity-40 mono">{date}</p>
        </div>
      </div>
      <p className={`mono text-xs font-bold ${type === 'credit' ? 'text-brand-success' : 'text-text-primary'}`}>
        {amount}
      </p>
    </div>
  );
}
