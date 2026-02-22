import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowUpRight, 
  AlertCircle, 
  Loader2, 
  ShieldCheck,
  Info
} from 'lucide-react';
import { formatCurrency } from '../lib/utils';

export const SendCrypto: React.FC = () => {
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const sendMutation = useMutation({
    mutationFn: async (data: { receiverAddress: string, amount: number }) => {
      const { data: res } = await axios.post('/api/transactions/send', data);
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      navigate('/');
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Transaction failed');
      setShowConfirm(false);
    }
  });

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!address.startsWith('0x') || address.length < 40) {
      setError('Invalid wallet address format');
      return;
    }
    if (parseFloat(amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    sendMutation.mutate({ 
      receiverAddress: address, 
      amount: parseFloat(amount) 
    });
  };

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Send Crypto</h1>
        <p className="text-slate-500">Transfer assets securely to any wallet address</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-sm font-medium text-slate-700">Secure Transaction Protocol Active</span>
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          {!showConfirm ? (
            <form onSubmit={handleInitialSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Recipient Address</label>
                <input
                  type="text"
                  required
                  placeholder="0x..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 font-mono text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Amount (USDC)</label>
                <div className="relative">
                  <input
                    type="number"
                    required
                    step="0.01"
                    placeholder="0.00"
                    className="w-full pl-4 pr-16 py-3 rounded-xl border border-slate-200 font-bold text-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">USDC</span>
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-xl flex gap-3">
                <Info className="w-5 h-5 text-blue-500 flex-shrink-0" />
                <p className="text-xs text-blue-700 leading-relaxed">
                  Transactions are processed instantly on the SecureVault network. A small network fee of 0.5% will be applied to cover infrastructure costs.
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200"
              >
                Review Transaction
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-slate-500 text-sm uppercase tracking-widest font-bold">Confirm Transaction</p>
                <h2 className="text-4xl font-bold text-slate-900">{formatCurrency(parseFloat(amount))}</h2>
              </div>

              <div className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Recipient</span>
                  <span className="font-mono font-bold text-slate-900">{address.slice(0, 10)}...{address.slice(-10)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Network Fee (0.5%)</span>
                  <span className="font-bold text-slate-900">{formatCurrency(parseFloat(amount) * 0.005)}</span>
                </div>
                <div className="pt-4 border-t border-slate-200 flex justify-between font-bold">
                  <span className="text-slate-900">Total to Deduct</span>
                  <span className="text-emerald-600">{formatCurrency(parseFloat(amount) * 1.005)}</span>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 px-6 py-4 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={sendMutation.isPending}
                  className="flex-1 bg-emerald-500 text-white py-4 rounded-xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-emerald-100"
                >
                  {sendMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                  Confirm & Send
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
