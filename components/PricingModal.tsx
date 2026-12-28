import React, { useState } from 'react';
import { SubscriptionTier } from '../types';
import PaymentModal, { PaymentItem } from './PaymentModal';

interface PricingModalProps {
  currentTier: SubscriptionTier;
  onSelectTier: (tier: SubscriptionTier) => void;
  onClose: () => void;
  onOpenLegal?: (doc: 'privacy' | 'terms') => void;
  onOpenSettings?: () => void;
}

const PricingModal: React.FC<PricingModalProps> = ({
  currentTier,
  onClose,
  onOpenLegal,
  onOpenSettings,
}) => {
  const [supportItem, setSupportItem] = useState<PaymentItem | null>(null);

  const plans = [
    {
      id: SubscriptionTier.FREE,
      name: 'Included Suite',
      price: 'Included',
      cadence: 'with app',
      description: 'All 20 Empire modules, interactive calculators, OmniChat, Voice, Music, and Creative Lab included out of the box.',
      features: [
        'All 20 Grounded Empire Apps',
        'OmniChat & Search Grounding',
        'Interactive Domain Calculators',
        'Audio Hub & Music Studio',
        'Bring Your Own Gemini API Key'
      ],
      color: 'bg-emerald-600 text-white',
      popular: true
    },
    {
      id: SubscriptionTier.PRO,
      name: 'Power Workflows',
      price: 'Storefront',
      cadence: 'managed',
      description: 'Use your own Gemini API key in Settings or connect to a hosted Don’s Empire API backend for high-throughput sessions.',
      features: [
        'Gemini 3.8 Flash & 3.5 Flash Lite',
        'Deep Thinking Mode & Search Grounding',
        'Creative Lab Image Generation',
        'Code Smith Developer Assistant',
        'Custom Hosted API Endpoint Support'
      ],
      color: 'bg-indigo-600 text-white',
      popular: false
    },
    {
      id: SubscriptionTier.ELITE,
      name: 'Enterprise & Support',
      price: 'Direct',
      cadence: 'support',
      description: 'Need custom organizational licensing, multi-device onboarding, or dedicated support for your team?',
      features: [
        'Dedicated Email Support',
        'Custom Hosted Proxy Guidance',
        'Storefront License Assistance',
        'All 20 Specialized Tool Modules',
        'Zero Third-Party Ad Trackers'
      ],
      color: 'bg-amber-500 text-slate-950',
      popular: false
    }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 rounded-3xl sm:rounded-[2.5rem] border border-slate-800 shadow-[0_0_50px_-12px_rgba(79,70,229,0.3)] relative p-5 sm:p-8 md:p-10 my-auto max-h-[92vh] overflow-y-auto custom-scrollbar">
        <button
          onClick={onClose}
          aria-label="Close license modal"
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors p-2 rounded-xl hover:bg-slate-800 cursor-pointer"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <header className="text-center mb-8 pr-6">
          <div className="inline-block px-4 py-1.5 mb-3 rounded-full bg-indigo-500/10 border border-indigo-500/20">
            <span className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">
              Don&apos;s Grounded AI Empire • v1.5.0
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black mb-3 tracking-tighter text-white">
            License &amp; Access Overview
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed">
            All 20 Empire modules are included with your app installation. Licensing is managed through your device&apos;s
            official app storefront with zero external digital checkout links.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col rounded-3xl p-6 border transition-all relative ${
                plan.popular
                  ? 'border-emerald-500/60 bg-emerald-500/[0.04]'
                  : 'border-slate-800 bg-slate-900/60'
              } ${currentTier === plan.id ? 'ring-2 ring-indigo-500/50' : ''}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-emerald-600 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg whitespace-nowrap">
                    Included With App
                  </span>
                </div>
              )}

              <div className="mb-4 pt-1">
                <h3 className="text-lg font-black mb-1 tracking-tight text-white">{plan.name}</h3>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black text-white">{plan.price}</span>
                  <span className="text-slate-400 text-xs font-bold">{plan.cadence}</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 mb-6 leading-relaxed flex-1">
                {plan.description}
              </p>

              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, i) => (
                  <li key={i} className="text-xs flex items-center gap-2.5 text-slate-300">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 bg-indigo-500/20 text-indigo-400">
                      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {plan.id === SubscriptionTier.FREE ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  Continue Using Suite
                </button>
              ) : plan.id === SubscriptionTier.PRO && onOpenSettings ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                >
                  Configure API Key
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setSupportItem({
                      id: `license_${plan.id}`,
                      name: plan.name,
                      amount: 0,
                      formattedPrice: 'Storefront Managed',
                      type: 'subscription',
                      tier: plan.id,
                      description: plan.description,
                    })
                  }
                  className={`w-full py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer ${plan.color} hover:opacity-90`}
                >
                  License &amp; Support Info
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 pt-5 border-t border-slate-800/60 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.15em] font-bold text-center sm:text-left">
            STOREFRONT-MANAGED LICENSE • ZERO THIRD-PARTY AD TRACKERS
          </p>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal?.('privacy');
              }}
              className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal?.('terms');
              }}
              className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
          </div>
        </div>

        {supportItem && (
          <PaymentModal
            item={supportItem}
            isOpen={Boolean(supportItem)}
            onClose={() => setSupportItem(null)}
          />
        )}
      </div>
    </div>
  );
};

export default PricingModal;
