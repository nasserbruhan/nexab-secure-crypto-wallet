import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  History,
  TrendingUp,
  ShieldCheck,
  Copy,
  CheckCircle2
} from 'lucide-react';
import { formatCurrency, truncateAddress, cn } from '../lib/utils';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

export const Dashboard: React.FC = () => {
  const [copied, setCopied] = React.useState(false);

  const { data: wallet, isLoading: walletLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await axios.get('/api/wallet');
      return data;
    }
  });

  const { data: transactions, isLoading: txLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      const { data } = await axios.get('/api/transactions');
      return data;
    }
  });

  const copyToClipboard = () => {
    if (wallet?.address) {
      navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (walletLoading || txLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500">Welcome back to your secure wallet</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-sm font-medium border border-emerald-100">
          <ShieldCheck className="w-4 h-4" />
          Account Protected
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
              <Wallet className="w-6 h-6 text-emerald-400" />
            </div>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Balance</span>
          </div>
          <div className="space-y-1">
            <h2 className="text-3xl font-bold">{formatCurrency(wallet?.balance || 0)}</h2>
            <p className="text-emerald-400 text-sm flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +2.4% from last month
            </p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
              <ArrowUpRight className="w-6 h-6 text-slate-600" />
            </div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Wallet Address</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <code className="text-sm font-mono text-slate-900 bg-slate-50 px-2 py-1 rounded">
              {truncateAddress(wallet?.address)}
            </code>
            <button 
              onClick={copyToClipboard}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
            >
              {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-4">
          <Link 
            to="/send"
            className="flex flex-col items-center justify-center gap-2 bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
              <ArrowUpRight className="w-6 h-6 text-emerald-600 group-hover:text-white" />
            </div>
            <span className="text-sm font-semibold text-slate-900">Send</span>
          </Link>
          <Link 
            to="/receive"
            className="flex flex-col items-center justify-center gap-2 bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
              <ArrowDownLeft className="w-6 h-6 text-emerald-600 group-hover:text-white" />
            </div>
            <span className="text-sm font-semibold text-slate-900">Receive</span>
          </Link>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-slate-400" />
            <h3 className="font-bold text-slate-900">Recent Transactions</h3>
          </div>
          <Link to="/wallet" className="text-sm font-semibold text-emerald-600 hover:underline">View All</Link>
        </div>
        <div className="divide-y divide-slate-100">
          {transactions?.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No transactions yet. Start by sending some crypto!
            </div>
          ) : (
            transactions?.slice(0, 5).map((tx: any) => (
              <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center",
                    tx.type === 'send' ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
                  )}>
                    {tx.type === 'send' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {tx.type === 'send' ? 'Sent to' : 'Received from'}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">{truncateAddress(tx.receiver_address)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "text-sm font-bold",
                    tx.type === 'send' ? "text-slate-900" : "text-emerald-600"
                  )}>
                    {tx.type === 'send' ? '-' : '+'}{formatCurrency(tx.amount)}
                  </p>
                  <p className="text-xs text-slate-400">{new Date(tx.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
