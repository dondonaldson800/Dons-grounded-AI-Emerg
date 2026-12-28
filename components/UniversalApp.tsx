import React, { useState, useRef, useEffect } from 'react';
import { useUser } from '../contexts/UserContext';
import { SubscriptionTier, Message } from '../types';
import { AppEmpireConfig, getTheme, ALL_EMPIRE_APPS, AppConfig } from '../themeManager';
import { AppInteractiveTools } from './AppInteractiveTools';
import { runUniversalQuery, formatAIError } from '../services/gemini';

interface UniversalAppProps {
  appName?: string;
  appKey?: string;
  appIcon?: string;
  appDesc?: string;
  tier: SubscriptionTier;
  onClose: () => void;
  standaloneMode?: boolean;
  onOpenSettings?: () => void;
}

const SUPPORT_EMAIL = 'dondonaldson800@gmail.com';

const UniversalApp: React.FC<UniversalAppProps> = ({
  appName,
  appKey: initialAppKey,
  appIcon,
  appDesc,
  onClose,
  standaloneMode = false,
  onOpenSettings,
}) => {
  const { incrementTaskCount } = useUser();

  const matchedKey = initialAppKey || Object.keys(AppEmpireConfig).find(k =>
    appName && (AppEmpireConfig[k].name.toLowerCase().includes(appName.toLowerCase()) || appName.toLowerCase().includes(AppEmpireConfig[k].name.toLowerCase()))
  ) || 'law';

  const [activeAppKey, setActiveAppKey] = useState<string>(matchedKey);
  const [activeView, setActiveView] = useState<'consult' | 'tool' | 'brief'>('consult');
  const [searchGroundingActive, setSearchGroundingActive] = useState<boolean>(true);
  const [appSelectorOpen, setAppSelectorOpen] = useState<boolean>(false);

  const currentConfig: AppConfig = getTheme(activeAppKey);

  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: standaloneMode
        ? `Welcome to ${appName || currentConfig.name}.\n\n${appDesc || currentConfig.tagline}\n\nHow can I help you today? You can select a quick prompt below or run the dedicated ${currentConfig.toolName}.`
        : `Welcome to Don's ${currentConfig.name} (${currentConfig.id}/20).\n\n${currentConfig.tagline}\n\nHow can I help you today? You can select a quick prompt below or run the dedicated ${currentConfig.toolName}.`
    }
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Consultation brief preparation state (local only; never silently drops PII)
  const [briefNotes, setBriefNotes] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleSwitchApp = (key: string) => {
    setActiveAppKey(key);
    setAppSelectorOpen(false);
    setLastError(null);
    const newConfig = getTheme(key);
    setMessages([
      {
        role: 'model',
        text: `Switched to Don's ${newConfig.name} (${newConfig.id}/20).\n\n${newConfig.tagline}\n\nHow can I assist your analysis today?`
      }
    ]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  const handleSend = async (customPrompt?: string) => {
    const userMsg = customPrompt || input.trim();
    if (!userMsg) return;

    if (!customPrompt) setInput('');
    setLastError(null);
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsGenerating(true);
    incrementTaskCount();

    try {
      const systemInstruction = standaloneMode
        ? `You are a specialized ${currentConfig.promptRole} for ${appName || currentConfig.name}.
Provide accurate, structured, and rigorous professional-grade analysis.
Format key findings clearly with bold headings, bullet points, and practical action steps.
Always include a brief professional advisory note at the end.`
        : `You are Don's specialized ${currentConfig.promptRole} for ${currentConfig.name} (${currentConfig.id}/20 in Don's Grounded AI Empire).
Provide accurate, structured, and rigorous professional-grade analysis.
Format key findings clearly with bold headings, bullet points, and practical action steps.
Always include a brief professional advisory note at the end.`;

      const { text: responseText, links } = await runUniversalQuery({
        systemInstruction,
        domainContext: `${currentConfig.name} (${currentConfig.tagline})`,
        query: userMsg,
        searchGrounding: searchGroundingActive
      });

      setMessages(prev => [...prev, {
        role: 'model',
        text: responseText,
        groundingLinks: links.length > 0 ? links : undefined
      }]);
    } catch (error) {
      console.error('UniversalApp query error:', error);
      const errMsg = formatAIError(error);
      setLastError(errMsg);
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: `Request could not be completed: ${errMsg}`
        }
      ]);
    } finally {
      setIsGenerating(false);
    }
  };

  const buildConsultationSummary = (): string => {
    const recentExchanges = messages
      .slice(1)
      .map(m => `${m.role === 'user' ? 'User' : currentConfig.name}: ${m.text}`)
      .join('\n\n');

    return [
      `Don's Grounded AI Empire — ${currentConfig.name} (App ${currentConfig.id}/20)`,
      `Category: ${currentConfig.category}`,
      '',
      'Notes / Goals:',
      briefNotes.trim() || '(No custom notes entered)',
      '',
      'Recent AI Session Summary:',
      recentExchanges || '(No AI queries run in this session yet)',
    ].join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildConsultationSummary());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setCopiedSummary(false);
    }
  };

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `${currentConfig.name} Inquiry — Don's Grounded AI Empire`
  )}&body=${encodeURIComponent(buildConsultationSummary().slice(0, 1800))}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col animate-in fade-in duration-200">
      {/* Top Header */}
      <header className="safe-area-top px-3 sm:px-6 pb-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/90 backdrop-blur-xl relative z-20">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center text-lg sm:text-xl shadow-lg border border-slate-700/50 shrink-0"
            style={{ backgroundColor: `${currentConfig.primaryColor}33`, borderColor: currentConfig.primaryColor }}
          >
            {appIcon || currentConfig.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-indigo-400 font-bold border border-slate-700">
                {standaloneMode ? 'MODULE' : `APP ${currentConfig.id}/20`}
              </span>
              <h2 className="text-sm sm:text-lg font-black text-white truncate">
                {standaloneMode && appName ? appName : currentConfig.name}
              </h2>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block truncate">{standaloneMode && appDesc ? appDesc : currentConfig.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!standaloneMode && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAppSelectorOpen(!appSelectorOpen)}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-black text-slate-200 flex items-center gap-1.5 border border-slate-700 transition-all cursor-pointer"
              >
                <span>Switch ({currentConfig.id}/20)</span>
                <span className="text-[10px]">▼</span>
              </button>

              {appSelectorOpen && (
                <div className="absolute right-0 mt-2 w-72 max-h-96 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 custom-scrollbar grid grid-cols-1 gap-1">
                  <div className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-800">
                    All 20 Empire Applications
                  </div>
                  {ALL_EMPIRE_APPS.map(app => (
                    <button
                      key={app.key}
                      type="button"
                      onClick={() => handleSwitchApp(app.key)}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 transition-all text-xs cursor-pointer ${
                        app.key === activeAppKey ? 'bg-indigo-600/30 text-white font-bold border border-indigo-500/40' : 'hover:bg-slate-800/60 text-slate-300'
                      }`}
                    >
                      <span className="text-base">{app.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] text-slate-500">{app.id}</span>
                          <span className="text-[8px] uppercase tracking-wider text-slate-400">{app.category.split(' ')[0]}</span>
                        </div>
                        <div className="truncate font-semibold">{app.name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Close Application"
          >
            ✕
          </button>
        </div>
      </header>

      {/* Navigation Sub-Tabs */}
      <div className="px-3 sm:px-6 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('consult')}
            className={`px-3 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeView === 'consult' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>💬</span> AI Consult
          </button>
          <button
            type="button"
            onClick={() => setActiveView('tool')}
            className={`px-3 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeView === 'tool' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>⚡</span> {currentConfig.toolName.split(' ')[0]} Tool
          </button>
          <button
            type="button"
            onClick={() => setActiveView('brief')}
            className={`px-3 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
              activeView === 'brief' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>📋</span> Summary &amp; Contact
          </button>
        </div>

        {activeView === 'consult' && (
          <button
            type="button"
            onClick={() => setSearchGroundingActive(!searchGroundingActive)}
            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
              searchGroundingActive
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-800 text-slate-500 border-slate-700'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${searchGroundingActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`}></span>
            Grounding: {searchGroundingActive ? 'ON' : 'OFF'}
          </button>
        )}
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-slate-950">
        <div className="max-w-4xl mx-auto space-y-6">
          {lastError && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>{lastError}</span>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black uppercase text-[10px] tracking-wider shrink-0 cursor-pointer"
                >
                  Open Settings
                </button>
              )}
            </div>
          )}

          {/* VIEW 1: AI CONSULTATION */}
          {activeView === 'consult' && (
            <div className="space-y-6">
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 space-y-2">
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <span>⚡</span> Instant Analysis Starters
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentConfig.quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="text-left p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 text-xs text-slate-300 hover:text-white transition-all group flex items-start gap-2 cursor-pointer"
                    >
                      <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform">→</span>
                      <span className="leading-snug">{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-sm ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-slate-900 border border-slate-700 text-slate-300'
                    }`}>
                      {msg.role === 'user' ? 'U' : currentConfig.icon}
                    </div>
                    <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-slate-900/70 border border-slate-800 text-slate-200 rounded-tl-none space-y-3'
                    }`}>
                      <div className="whitespace-pre-wrap font-sans">{msg.text}</div>

                      {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                        <div className="pt-3 mt-3 border-t border-slate-800 text-xs space-y-1.5">
                          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                            Verified Grounding Sources:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {msg.groundingLinks.map((link, lIdx) => (
                              <a
                                key={lIdx}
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
                    </div>
                  </div>
                ))}

                {isGenerating && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                      <span className="animate-spin text-sm">⚙️</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl rounded-tl-none p-4 flex items-center gap-2">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                      <span className="text-xs text-slate-400 font-mono ml-2">Querying {currentConfig.name}...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {/* VIEW 2: INTERACTIVE SPECIALIZED TOOL */}
          {activeView === 'tool' && (
            <div className="space-y-6">
              <AppInteractiveTools
                toolType={currentConfig.toolType}
                toolName={currentConfig.toolName}
                primaryColor={currentConfig.primaryColor}
                accentColor={currentConfig.accentColor}
                onSendToAI={(prompt) => {
                  setActiveView('consult');
                  handleSend(prompt);
                }}
              />
            </div>
          )}

          {/* VIEW 3: HONEST CONSULTATION SUMMARY & DIRECT EMAIL CONTACT */}
          {activeView === 'brief' && (
            <div className="space-y-6">
              <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-5 backdrop-blur-xl">
                <div>
                  <h3 className="text-lg font-black text-white">Export Summary or Contact Support</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Prepare notes for your licensed {currentConfig.name} professional or email Don&apos;s Empire support.
                    Nothing is uploaded or stored on any external server until you choose to copy or send it yourself.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                    Your Notes / Questions
                  </label>
                  <textarea
                    value={briefNotes}
                    onChange={e => setBriefNotes(e.target.value)}
                    placeholder={`Add context or key questions from your ${currentConfig.name} session...`}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white focus:outline-none focus:border-indigo-500 min-h-[110px] resize-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                  >
                    {copiedSummary ? '✓ Summary Copied to Clipboard' : '📋 Copy Session Summary'}
                  </button>
                  <a
                    href={mailtoHref}
                    className="flex-1 py-3 px-4 rounded-xl text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg hover:opacity-90"
                    style={{ backgroundColor: currentConfig.primaryColor }}
                  >
                    <span>✉️ Email {SUPPORT_EMAIL}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Fixed Input for Consult Mode */}
      {activeView === 'consult' && (
        <div className="safe-area-bottom p-3 sm:p-4 bg-slate-900 border-t border-slate-800">
          <div className="max-w-4xl mx-auto relative flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={standaloneMode ? `Ask ${appName || currentConfig.name}...` : `Ask Don's ${currentConfig.name}...`}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-full pl-5 pr-14 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!input.trim() || isGenerating}
              className="absolute right-1.5 top-1.5 bottom-1.5 aspect-square rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span className="text-white text-sm font-bold">↑</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversalApp;
