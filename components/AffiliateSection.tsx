import React from 'react';
import { analytics, logEvent } from '../services/firebase';

const DEFAULT_STOREFRONT_URL = 'https://donsempire.myshopify.com';

const AffiliateSection: React.FC = () => {
  const configuredUrl = (import.meta.env.VITE_AFFILIATE_URL || '').trim();
  const targetUrl = configuredUrl || DEFAULT_STOREFRONT_URL;

  const openResourceLink = () => {
    if (analytics) {
      logEvent(analytics, 'resource_click', {
        app_type: 'dons_empire',
        project_id: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dons-empire'
      });
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div id="affiliate-section" className="text-center my-5 p-4 bg-slate-900/40 rounded-2xl border border-slate-800/50 backdrop-blur-md">
      <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Don's Empire Storefront</h3>
      <button
        id="monetize-btn"
        onClick={openResourceLink}
        className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 active:scale-95 cursor-pointer"
      >
        Visit Official Storefront
      </button>
      <p className="mt-3 text-[10px] text-slate-500 italic">
        Official merchandise and published resources from Don's Empire.
      </p>
    </div>
  );
};

export default AffiliateSection;
