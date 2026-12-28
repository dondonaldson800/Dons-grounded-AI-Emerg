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
  onSelectTier,
  onClose,
  onOpenLegal,
}) => {
  const [checkoutItem, setCheckoutItem] = useState<PaymentItem | null>(null);
  const tiers = [
    {
      id: SubscriptionTier.FREE,
      name: 'Free Trial',
      price: '$0',
      period: '3 days free',
      description: '3-day free trial. All 20 Empire Apps included, free to try.',
      features: [
        'All 20 Empire Apps included',
        'Standard OmniChat (Lite)',
        'Basic Explorer Access',
        'Image Generation (1K)',
        'Standard Voice Hub',
      ],
      color: 'bg-slate-700 text-white',
      buttonText: 'Start 3-Day Free Trial',
    },
    {
      id: SubscriptionTier.BASIC,
      name: 'Basic',
      price: '$4.99',
      period: '/mo',
      description: 'Keep all 20 apps after your 3-day free trial. Standard features, no extras.',
      features: [
        'All 20 Empire Apps included',
        'Standard OmniChat',
        'Basic Explorer Access',
        'Image Generation (1K)',
        'Standard Voice Hub',
      ],
      color: 'bg-emerald-600 text-white',
      buttonText: 'Start Basic — 3 Days Free',
      trial: true,
    },
    {
      id: SubscriptionTier.PRO,
      name: 'Pro',
      price: '$9.99',
      period: '/mo',
      description: 'All 20 Empire Apps plus deeper reasoning, search grounding, and 4K creative tools.',
      features: [
        'All 20 Empire Apps included',
        'Advanced OmniChat (Pro)',
        'Deep Thinking Mode 🧠',
        'Real-time Search Grounding',
        'High-Res Image (4K)',
        'Priority Processing',
      ],
      color: 'bg-indigo-600 text-white',
      buttonText: 'Upgrade to Pro',
      popular: true,
    },
    {
      id: SubscriptionTier.ELITE,
      name: 'Elite',
      price: '$19.99',
      period: '/mo',
      description: 'The complete unlimited tier across all 20 Empire Apps.',
      features: [
        'All 20 Empire Apps included',
        'Video Generation 🎬',
        'Google Maps Grounding 📍',
        'Multi-Speaker Voice Synthesis',
        'Shared Credits across Series',
      ],
      color: 'bg-amber-500 text-slate-900',
      buttonText: 'Get Elite Access',
    },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-5xl bg-slate-900 rounded-[2rem] border border-slate-800 shadow-[0_0_50px_-12px_rgba(79,70,229,0.3)] relative p-6 sm:p-10 my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pricing"
          className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors p-2 cursor-pointer"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <header className="text-center mb-10">
          <div className="inline-block px-4 py-1.5 mb-4 rounded-full bg-indigo-500/10 border border-indigo-500/20">
            <span className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">
              All 20 Empire Apps • Every Tier
            </span>
          </div>
          <h2 className="text-3xl md:text-5xl font-black mb-3 tracking-tighter text-white">
            Grounded Intelligence Plans
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm md:text-base leading-relaxed">
            Start with a 3-day free trial. Every plan includes all 20 Don&apos;s Empire apps — upgrade anytime for deeper models and creative power.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`flex flex-col rounded-[1.75rem] p-6 border transition-all duration-300 relative ${
                tier.popular
                  ? 'border-indigo-500 bg-indigo-500/[0.05] shadow-[0_20px_40px_-15px_rgba(79,70,229,0.2)]'
                  : 'border-slate-800 bg-slate-900/60'
              } ${currentTier === tier.id ? 'ring-2 ring-emerald-500/50 border-emerald-500/50' : ''}`}
            >
              {tier.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-indigo-600 text-white text-[10px] font-black px-3.5 py-1 rounded-full uppercase tracking-widest shadow-lg whitespace-nowrap">
                    Recommended
                  </span>
                </div>
              )}
              {tier.trial && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-emerald-600 text-white text-[10px] font-black px-3.5 py-1 rounded-full uppercase tracking-widest shadow-lg whitespace-nowrap">
                    3 Days Free
                  </span>
                </div>
              )}

              <div className="mb-5">
                <h3 className="text-xl font-black mb-1 tracking-tight text-white">{tier.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white">{tier.price}</span>
                  <span className="text-slate-400 text-xs font-bold">{tier.period}</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 mb-6 leading-relaxed flex-1">
                {tier.description}
              </p>

              <ul className="space-y-3 mb-7">
                {tier.features.map((feature, i) => (
                  <li key={i} className="text-xs flex items-center gap-2.5 text-slate-300">
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                        tier.popular ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-emerald-400'
                      }`}
                    >
                      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  if (currentTier === tier.id) return;
                  if (tier.id === SubscriptionTier.FREE) {
                    onSelectTier(SubscriptionTier.FREE);
                  } else {
                    setCheckoutItem({
                      id: `tier_${tier.id}`,
                      name: `${tier.name} (${tier.price}/mo)`,
                      amount:
                        tier.id === SubscriptionTier.BASIC
                          ? 4.99
                          : tier.id === SubscriptionTier.PRO
                          ? 9.99
                          : 19.99,
                      formattedPrice: `${tier.price}/mo`,
                      type: 'subscription',
                      tier: tier.id,
                      description: tier.description,
                    });
                  }
                }}
                disabled={currentTier === tier.id}
                className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer ${
                  currentTier === tier.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-default'
                    : `${tier.color} hover:opacity-95 active:scale-[0.98] shadow-lg`
                }`}
              >
                {currentTier === tier.id
                  ? tier.id === SubscriptionTier.ELITE
                    ? '👑 Elite Plan Active'
                    : 'Active Plan'
                  : tier.buttonText}
              </button>

              {tier.id !== SubscriptionTier.FREE && (
                <div className="mt-2.5 flex items-center justify-center gap-2 text-[10px] text-slate-400">
                  <span className="text-[#00D632] font-black font-mono">$ Cash App</span>
                  <span>•</span>
                  <span className="text-[#635BFF] font-black">💳 Stripe</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold">
            3-DAY FREE TRIAL • ALL 20 APPS INCLUDED • CANCEL ANYTIME
          </p>
          <div className="flex gap-4">
            {onOpenLegal ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </>
            ) : (
              <>
                <a
                  href="/privacy-policy.html"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors"
                >
                  Privacy Policy
                </a>
                <a
                  href="/terms-of-service.html"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-slate-400 hover:text-indigo-400 uppercase tracking-widest font-black transition-colors"
                >
                  Terms of Service
                </a>
              </>
            )}
          </div>
        </div>

        {checkoutItem && (
          <PaymentModal
            item={checkoutItem}
            isOpen={Boolean(checkoutItem)}
            onClose={() => setCheckoutItem(null)}
            onSuccess={() => {
              if (checkoutItem.tier) {
                onSelectTier(checkoutItem.tier);
              }
              setCheckoutItem(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default PricingModal;
