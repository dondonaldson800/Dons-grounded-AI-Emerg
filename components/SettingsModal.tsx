import React, { useState } from 'react';
import {
  getCustomApiKey,
  setCustomApiKey,
  getApiBaseUrl,
  setApiBaseUrl,
} from '../services/gemini';

interface SettingsModalProps {
  onClose: () => void;
  onSaved?: () => void;
  onOpenLegal?: (doc: 'privacy' | 'terms') => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  onSaved,
  onOpenLegal,
}) => {
  const [apiKey, setApiKey] = useState<string>(getCustomApiKey());
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(getApiBaseUrl());
  const [showKey, setShowKey] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomApiKey(apiKey);
    setApiBaseUrl(apiBaseUrl);
    setSavedNotice('Settings saved on this device.');
    onSaved?.();
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleClear = () => {
    setApiKey('');
    setApiBaseUrlState('');
    setCustomApiKey('');
    setApiBaseUrl('');
    setSavedNotice('Cleared saved API key and server URL.');
    onSaved?.();
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const isConfigured = Boolean(apiKey.trim() || apiBaseUrl.trim());

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-7 relative my-auto max-h-[92vh] overflow-y-auto custom-scrollbar space-y-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
        >
          ✕
        </button>

        <div className="pr-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">⚙️</span>
            <h2 className="text-xl font-black text-white tracking-tight">App Settings</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Configure your Gemini API key for standalone mobile &amp; Fire OS installations, or optionally point to your
            own hosted Don&apos;s Empire API backend.
          </p>
        </div>

        <div className={`px-3.5 py-2.5 rounded-2xl border text-xs flex items-center justify-between ${
          isConfigured
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          <span className="font-bold">AI Connection Status</span>
          <span className="text-[10px] font-black uppercase tracking-wider">
            {isConfigured ? 'Configured' : 'API Key Needed'}
          </span>
        </div>

        {savedNotice && (
          <div className="px-3.5 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-xs font-semibold">
            ✓ {savedNotice}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="settings-gemini-key" className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Gemini API Key
              </label>
              <button
                type="button"
                onClick={() => setShowKey(prev => !prev)}
                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="settings-gemini-key"
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Stored locally on your device only. Sent directly to Google Gemini API (or your custom backend below) when
              you run AI requests.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-api-url" className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
              Hosted API Base URL (Optional)
            </label>
            <input
              id="settings-api-url"
              type="url"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrlState(e.target.value)}
              placeholder="https://your-empire-backend.example.com"
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Leave blank to connect directly to Google Gemini from this device.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
            >
              Save Settings
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
            >
              Clear
            </button>
          </div>
        </form>

        {/* Legal & Support Footer */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Don&apos;s Grounded AI Empire • v1.5.0</span>
            <span className="font-mono text-slate-500">com.donsempire</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegal?.('privacy');
                }}
                className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegal?.('terms');
                }}
                className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                Terms of Service
              </button>
            </div>
            <a
              href="mailto:dondonaldson800@gmail.com"
              className="text-[11px] text-slate-400 hover:text-white font-mono"
            >
              dondonaldson800@gmail.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
