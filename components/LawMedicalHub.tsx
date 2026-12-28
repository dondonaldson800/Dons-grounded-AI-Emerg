import React, { useState } from 'react';
import { SubscriptionTier } from '../types';
import { runUniversalQuery, formatAIError } from "../services/gemini";
import { getTheme, ALL_EMPIRE_APPS, AppConfig } from '../themeManager';
import { AppInteractiveTools } from './AppInteractiveTools';

interface LawMedicalHubProps {
  tier: SubscriptionTier;
  onOpenSettings?: () => void;
}

const SUPPORT_EMAIL = 'dondonaldson800@gmail.com';

const LawMedicalHub: React.FC<LawMedicalHubProps> = ({ onOpenSettings }) => {
  const [selectedKey, setSelectedKey] = useState<string>('law');
  const [activeTab, setActiveTab] = useState<'consult' | 'tool' | 'summary'>('consult');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const [query, setQuery] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<Array<{ title: string; uri: string }>>([]);
  const [loading, setLoading] = useState(false);

  // Local summary preparation state (no fake PII backend)
  const [briefNotes, setBriefNotes] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const theme: AppConfig = getTheme(selectedKey);
  const categories = ['All', 'Legal & Finance', 'Health & Wellness', 'Home & Trades', 'Tech & Lifestyle'];

  const filteredApps = ALL_EMPIRE_APPS.filter(app =>
    categoryFilter === 'All' || app.category === categoryFilter
  );

  const handleSelectApp = (key: string) => {
    setSelectedKey(key);
    setResult(null);
    setErrorMsg(null);
    setGroundingLinks([]);
  };

  const handleConsult = async (customQuery?: string) => {
    const q = customQuery || query;
    if (!q.trim()) return;
    if (customQuery) setQuery(customQuery);
    setLoading(true);
    setResult(null);
    setErrorMsg(null);
    setGroundingLinks([]);

    try {
      const response = await runUniversalQuery({
        systemInstruction: `You are Don's specialized ${theme.promptRole} for ${theme.name} (${theme.id}/20).
Provide an in-depth, grounded, and professional analysis for the user query.
Use structured markdown, clear action items, and relevant legal/statute/clinical/trade standards.
Include a brief reminder that this is informational and not a substitute for licensed professionals.`,
        domainContext: `${theme.name} (${theme.tagline})`,
        query: q,
        searchGrounding: true,
      });

      setResult(response.text || 'No analysis generated.');
      setGroundingLinks(response.links || []);
    } catch (error) {
      console.error('Consultation Error:', error);
      setErrorMsg(formatAIError(error));
    } finally {
      setLoading(false);
    }
  };

  const buildSummaryText = () => {
    return [
      `Don's Grounded AI Empire — ${theme.name} (App ${theme.id}/20)`,
      `Query: ${query || '(none)'}`,
      '',
      'Notes:',
      briefNotes.trim() || '(none)',
      '',
      'AI Analysis:',
      result || '(No analysis generated yet)',
    ].join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <div className="h-full flex flex-col overflow-y-auto custom-scrollbar bg-slate-950 text-slate-100">
      <div className="p-4 md:p-8 max-w-6xl mx-auto w-full space-y-6">
        {/* Header with App Identification */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-indigo-400 font-bold border border-slate-700">
                APP {theme.id}/20
              </span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                {theme.category}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3 text-white">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-lg border shrink-0"
                style={{ backgroundColor: `${theme.primaryColor}33`, borderColor: theme.primaryColor }}
              >
                {theme.icon}
              </span>
              <span>{theme.name}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">{theme.tagline}</p>
          </div>
        </div>

        {/* 20 App Selector Carousel */}
        <div className="space-y-2 bg-slate-900/40 p-3 rounded-2xl border border-slate-800 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Select From All 20 Empire Applications:
            </div>
            <div className="flex gap-1 overflow-x-auto">
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer ${
                    categoryFilter === cat ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {cat.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 pt-1">
            {filteredApps.map((app) => (
              <button
                key={app.key}
                type="button"
                onClick={() => handleSelectApp(app.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 border cursor-pointer ${
                  selectedKey === app.key
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-600/30'
                    : 'bg-slate-950/80 text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800'
                }`}
              >
                <span>{app.icon}</span>
                <span className="font-mono text-[10px] opacity-60">{app.id}</span>
                <span className="truncate max-w-[120px]">{app.name.split('&')[0].trim()}</span>
              </button>
            ))}
          </div>
        </div>

        {/* View Switcher Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('consult')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeTab === 'consult' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <span>💬</span> AI Domain Consult
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tool')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeTab === 'tool' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <span>⚡</span> {theme.toolName.split(' ')[0]} Tool
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeTab === 'summary' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <span>📋</span> Summary &amp; Contact
          </button>
        </div>

        {/* TAB 1: AI CONSULTATION */}
        {activeTab === 'consult' && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 space-y-2">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <span>⚡</span> Pre-Loaded Quick Analysis Starters
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {theme.quickPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleConsult(prompt)}
                    className="text-left p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 text-xs text-slate-300 hover:text-white transition-all group flex items-start gap-2 cursor-pointer"
                  >
                    <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform">→</span>
                    <span className="leading-snug">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative bg-slate-900/60 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 backdrop-blur-xl">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                Custom {theme.name} Query
              </label>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Ask ${theme.promptRole} for analysis, calculations, or guidelines...`}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 min-h-[120px] resize-none transition-all"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleConsult()}
                  disabled={loading || !query.trim()}
                  className="px-6 sm:px-8 py-3 disabled:opacity-50 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 text-white shadow-lg hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {loading ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Querying {theme.name}...
                    </>
                  ) : (
                    <>
                      <span>{theme.buttonText}</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <strong className="text-amber-300 block mb-0.5">AI Request Failed</strong>
                  <span>{errorMsg}</span>
                </div>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black uppercase text-[10px] tracking-wider shrink-0 cursor-pointer"
                  >
                    Open Settings
                  </button>
                )}
              </div>
            )}

            {result && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 backdrop-blur-xl animate-in fade-in duration-300">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4 gap-2">
                  <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse"></span>
                    {theme.name} Intelligence Report
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="text-[10px] text-slate-300 hover:text-white font-black uppercase tracking-widest flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer"
                  >
                    {copiedSummary ? '✓ Copied' : '📋 Copy Report'}
                  </button>
                </div>

                <div className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {result}
                </div>

                {groundingLinks.length > 0 && (
                  <div className="pt-4 border-t border-slate-800 space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Verified Reference Sources:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {groundingLinks.map((link, idx) => (
                        <a
                          key={idx}
                          href={link.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-indigo-400 hover:text-indigo-300 text-[11px] font-mono flex items-center gap-1"
                        >
                          <span>🔗</span> {link.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-800">
                  <p className="text-[10px] text-amber-500/80 font-bold uppercase tracking-wider leading-relaxed">
                    ⚠️ DISCLAIMER: Informational output generated by Don&apos;s Grounded AI Empire. Consult licensed {theme.name} practitioners for official decisions.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SPECIALIZED INTERACTIVE TOOL */}
        {activeTab === 'tool' && (
          <div className="space-y-6">
            <AppInteractiveTools
              toolType={theme.toolType}
              toolName={theme.toolName}
              primaryColor={theme.primaryColor}
              accentColor={theme.accentColor}
              onSendToAI={(prompt) => {
                setActiveTab('consult');
                handleConsult(prompt);
              }}
            />
          </div>
        )}

        {/* TAB 3: HONEST SUMMARY & DIRECT EMAIL CONTACT */}
        {activeTab === 'summary' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 backdrop-blur-xl space-y-5">
            <div>
              <h3 className="text-lg font-black text-white">Prepare Summary &amp; Contact</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Copy your {theme.name} session notes for a licensed professional or send a direct support inquiry to{' '}
                <span className="font-mono text-slate-200">{SUPPORT_EMAIL}</span>. Your notes stay on your device unless
                you choose to copy or email them.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Additional Notes
              </label>
              <textarea
                value={briefNotes}
                onChange={e => setBriefNotes(e.target.value)}
                placeholder="Summarize your goals, timeline, or questions..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white focus:outline-none focus:border-indigo-500 min-h-[120px] resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex-1 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black uppercase tracking-widest text-xs transition-all cursor-pointer"
              >
                {copiedSummary ? '✓ Summary Copied' : '📋 Copy Summary'}
              </button>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                  `${theme.name} Inquiry — Don's Grounded AI Empire`
                )}&body=${encodeURIComponent(buildSummaryText().slice(0, 1800))}`}
                className="flex-1 py-3.5 rounded-xl font-black uppercase tracking-widest text-xs text-white transition-all shadow-lg hover:opacity-90 flex items-center justify-center gap-2"
                style={{ backgroundColor: theme.primaryColor }}
              >
                <span>✉️ Email {SUPPORT_EMAIL}</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LawMedicalHub;
