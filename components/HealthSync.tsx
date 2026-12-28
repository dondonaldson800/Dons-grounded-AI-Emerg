import React, { useState } from 'react';
import { SubscriptionTier } from '../types';
import { runUniversalQuery, formatAIError } from "../services/gemini";
import { useUser } from '../contexts/UserContext';

interface HealthSyncProps {
  tier: SubscriptionTier;
  onOpenSettings?: () => void;
}

const HealthSync: React.FC<HealthSyncProps> = ({ onOpenSettings }) => {
  const { healthMetrics } = useUser();
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setResponse('');
    setErrorMsg(null);

    try {
      const result = await runUniversalQuery({
        systemInstruction: `Analyze the following health/medical query and provide grounded, helpful educational information.
IMPORTANT: Always include a clear medical disclaimer stating this is educational only and not professional medical advice.`,
        domainContext: 'Health Sync — Grounded Health & Wellness Education',
        query: query.trim(),
        searchGrounding: true,
      });

      setResponse(result.text || 'No response generated.');
    } catch (error) {
      console.error('HealthSync analysis error:', error);
      setErrorMsg(formatAIError(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 text-slate-900 overflow-y-auto custom-scrollbar">
      <div className="p-5 md:p-10 max-w-5xl mx-auto w-full space-y-10">
        {/* Header */}
        <header className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/20 shrink-0">
              <span className="text-2xl text-white">❤️</span>
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tighter">Health Sync</h2>
              <p className="text-slate-500 text-xs sm:text-sm">App 03: Grounded Wellness Intelligence &amp; Sample Biometrics</p>
            </div>
          </div>
        </header>

        {/* Biometrics Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {healthMetrics.map((metric, i) => (
            <div key={i} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{metric.label}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-light">{metric.value}</span>
                <span className="text-xs text-slate-400 font-medium">{metric.unit}</span>
              </div>
              <div className={`text-[9px] font-bold uppercase ${metric.trend === 'up' ? 'text-emerald-500' : metric.trend === 'down' ? 'text-rose-500' : 'text-slate-400'}`}>
                {metric.trend === 'up' ? '↑ Increasing' : metric.trend === 'down' ? '↓ Decreasing' : '→ Stable'}
              </div>
            </div>
          ))}
        </section>

        {/* AI Analysis Section */}
        <section className="bg-white rounded-[32px] border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-6 md:p-10 space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-xl font-black tracking-tight">AI Health Educator</h3>
              <p className="text-sm text-slate-500">Ask about wellness strategies, medications, or general symptoms. Educational use only.</p>
            </div>

            <div className="space-y-4">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., 'What are the common side effects of Lisinopril?' or 'Explain evidence-based habits for better sleep.'"
                className="w-full bg-slate-100 border-none rounded-3xl p-5 text-sm focus:ring-2 focus:ring-rose-500/20 transition-all min-h-[120px] resize-none"
              />
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isLoading || !query.trim()}
                className="w-full py-4 bg-rose-500 hover:bg-rose-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-500/20 cursor-pointer"
              >
                {isLoading ? 'Analyzing Query...' : 'Start AI Analysis'}
              </button>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <strong className="block mb-0.5">Unable to Reach Gemini AI</strong>
                  <span>{errorMsg}</span>
                </div>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-black uppercase text-[10px] tracking-wider shrink-0 cursor-pointer"
                  >
                    Open Settings
                  </button>
                )}
              </div>
            )}

            {response && (
              <div className="mt-6 p-6 sm:p-8 bg-rose-50 rounded-3xl border border-rose-100 space-y-4 animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-2 text-rose-600">
                  <span className="text-lg">🩺</span>
                  <span className="text-xs font-black uppercase tracking-widest">Educational Summary</span>
                </div>
                <div className="prose prose-slate prose-sm max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {response}
                </div>
                <div className="pt-4 border-t border-rose-200">
                  <p className="text-[10px] text-rose-500 italic font-medium">
                    Disclaimer: This information is for educational purposes only and does not constitute medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Health Insights */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-8">
          <div className="p-7 bg-indigo-600 rounded-[32px] text-white space-y-4">
            <h4 className="text-lg font-black tracking-tight">Wellness Snapshot</h4>
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-full border-8 border-white/20 flex items-center justify-center relative shrink-0">
                <div className="absolute inset-0 border-8 border-white rounded-full" style={{ clipPath: 'inset(0 0 15% 0)' }}></div>
                <span className="text-xl font-black">85</span>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold">Sample Wellness Baseline</p>
                <p className="text-xs text-white/70">Illustrative dashboard metrics for wellness goal tracking.</p>
              </div>
            </div>
          </div>
          <div className="p-7 bg-slate-900 rounded-[32px] text-white space-y-4">
            <h4 className="text-lg font-black tracking-tight">Preventative Checklist</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                <span className="text-xs font-medium">Annual Physical Exam</span>
                <span className="text-[10px] font-black text-indigo-400 uppercase">Recommended</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                <span className="text-xs font-medium">Routine Dental Checkup</span>
                <span className="text-[10px] font-black text-slate-400 uppercase">Every 6 Mos</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HealthSync;
