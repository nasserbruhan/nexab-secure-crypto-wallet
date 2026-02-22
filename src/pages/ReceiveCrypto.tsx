import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Wallet, 
  Copy, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownLeft,
  QrCode
} from 'lucide-react';
import { formatCurrency, truncateAddress } from '../lib/utils';

export const ReceiveCrypto: React.FC = () => {
  const [copied, setCopied] = React.useState(false);

  const { data: wallet, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await axios.get('/api/wallet');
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Receive Crypto</h1>
        <p className="text-slate-500">Share your address to receive digital assets</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 flex flex-col items-center space-y-8">
          {/* QR Code Placeholder */}
          <div className="w-48 h-48 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-4 text-center">
            <QrCode className="w-24 h-24 text-slate-300 mb-2" />
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Secure QR Generated</p>
          </div>

          <div className="w-full space-y-4">
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-500 mb-1">Your Wallet Address</p>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between gap-4">
                <code className="text-sm font-mono text-slate-900 break-all text-left">
                  {wallet?.address}
                </code>
                <button 
                  onClick={copyToClipboard}
                  className="flex-shrink-0 p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
                >
                  {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <p className="text-xs text-emerald-600 font-bold uppercase mb-1">Network</p>
                <p className="text-sm font-bold text-slate-900">SecureVault (USDC)</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-600 font-bold uppercase mb-1">Status</p>
                <p className="text-sm font-bold text-slate-900">Ready to Receive</p>
              </div>
            </div>
          </div>

          <div className="w-full p-4 bg-amber-50 rounded-xl flex gap-3">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <ArrowDownLeft className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">
              Only send <span className="font-bold">USDC</span> to this address via the SecureVault network. Sending other assets may result in permanent loss.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
