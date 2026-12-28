import React, { useState } from 'react';
import { SubscriptionTier } from '../types';

export interface PaymentItem {
  id: string;
  name: string;
  amount: number;
  formattedPrice: string;
  type: 'subscription' | 'tokens';
  tier?: SubscriptionTier;
  tokenCount?: number;
  description: string;
}

interface PaymentModalProps {
  item: PaymentItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const SUPPORT_EMAIL = 'dondonaldson800@gmail.com';

export const PaymentModal: React.FC<PaymentModalProps> = ({
  item,
  isOpen,
  onClose,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 relative overflow-hidden flex flex-col space-y-6">
        <button
          onClick={onClose}
          aria-label="Close license dialog"
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
        >
          ✕
        </button>

        <div className="border-b border-slate-800 pb-5 pr-8">
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
            License &amp; Support Information
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-white mt-1">{item.name}</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.description}</p>
        </div>

        <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3 text-xs text-slate-300 leading-relaxed">
          <p>
            <strong className="text-white">Storefront-Managed Access:</strong> All 20 Don&apos;s Grounded AI Empire
            tools, calculators, and core AI workflows are included with your app installation. Any digital license or
            entitlement is managed directly through your device&apos;s official app storefront.
          </p>
          <p>
            No third-party external payment links are used inside this application. To run live AI queries in a
            standalone installation, enter your own Gemini API key in <strong className="text-indigo-300">Settings</strong>.
          </p>
        </div>

        <div className="p-4 bg-indigo-500/10 border border-indigo-500/25 rounded-2xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">
              Developer &amp; License Support
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 transition-colors cursor-pointer"
            >
              {copiedEmail ? '✓ Copied' : 'Copy Email'}
            </button>
          </div>
          <div className="font-mono text-sm text-white break-all">{SUPPORT_EMAIL}</div>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Don's Grounded AI Empire Support — ${item.name}`)}`}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <span>Contact Support via Email</span>
            <span>↗</span>
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default PaymentModal;
