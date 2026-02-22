import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Users, 
  ArrowLeftRight, 
  Settings, 
  AlertTriangle,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { formatCurrency, truncateAddress } from '../lib/utils';

export const AdminPanel: React.FC = () => {
  const [feeInput, setFeeInput] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const queryClient = useQueryClient();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data } = await axios.get('/api/admin/stats');
      setFeeInput(data.feePercent);
      return data;
    }
  });

  const updateSettings = useMutation({
    mutationFn: async (feePercent: number) => {
      await axios.post('/api/admin/settings', { feePercent });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setSuccess('Settings updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
        <p className="text-slate-500">Platform monitoring and configuration</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Users</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats?.totalUsers}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center">
              <ArrowLeftRight className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Transactions</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats?.totalTransactions}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Flagged Items</p>
              <h3 className="text-2xl font-bold text-slate-900">0</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Settings */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-400" />
            <h3 className="font-bold text-slate-900">Platform Settings</h3>
          </div>
          <div className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Transaction Fee (%)</label>
              <div className="flex gap-4">
                <input
                  type="number"
                  step="0.1"
                  className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                />
                <button
                  onClick={() => updateSettings.mutate(parseFloat(feeInput))}
                  disabled={updateSettings.isPending}
                  className="bg-slate-900 text-white px-6 py-2 rounded-xl font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  {updateSettings.isPending ? 'Saving...' : 'Update'}
                </button>
              </div>
            </div>
            {success && (
              <div className="p-4 bg-emerald-50 text-emerald-700 rounded-xl flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {success}
              </div>
            )}
          </div>
        </div>

        {/* Recent Global Transactions */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Global Audit Log</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {stats?.recentTransactions.map((tx: any) => (
              <div key={tx.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <p className="font-mono text-slate-600">{truncateAddress(tx.receiver_address)}</p>
                  <p className="text-xs text-slate-400">{new Date(tx.created_at).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">{formatCurrency(tx.amount)}</p>
                  <p className="text-xs text-slate-400">Fee: {formatCurrency(tx.fee)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
