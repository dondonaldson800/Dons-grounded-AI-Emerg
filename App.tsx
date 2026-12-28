import React, { useState, useEffect, useCallback } from 'react';
import { AppTab, SubscriptionTier } from './types';
import ChatInterface from './components/ChatInterface';
import SearchMapsInterface from './components/SearchMapsInterface';
import CreativeLab from './components/CreativeLab';
import AudioHub from './components/AudioHub';
import MusicHub from './components/MusicHub';
import SeriesPreview from './components/SeriesPreview';
import LawMedicalHub from './components/LawMedicalHub';
import CodeSmith from './components/CodeSmith';
import HealthSync from './components/HealthSync';
import ManagementHub from './components/ManagementHub';
import PricingModal from './components/PricingModal';
import DailyRewardsModal from './components/DailyRewardsModal';
import EmpireStoreModal, { STORE_ITEMS } from './components/EmpireStoreModal';
import SettingsModal from './components/SettingsModal';
import LegalModal from './components/LegalModal';
import { useUser } from './contexts/UserContext';
import { hasConfiguredApiKey } from './services/gemini';

const APP_VERSION = '1.5.0';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CHAT);
  const [hasKey, setHasKey] = useState<boolean>(() => hasConfiguredApiKey());
  const [showPricing, setShowPricing] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [showDailyRewards, setShowDailyRewards] = useState<boolean>(false);
  const [hasSeenDailyRewards, setHasSeenDailyRewards] = useState<boolean>(false);
  const [showStore, setShowStore] = useState<boolean>(false);

  const {
    user,
    tier,
    canUseCloudAuth,
    signIn,
    logout,
    updateTier,
    loading,
    claimedToday,
    tokens,
    activeBadge,
    isMasterDeveloper,
  } = useUser();

  const activeBadgeIcon = activeBadge
    ? (STORE_ITEMS || []).find((item) => item.id === activeBadge)?.icon
    : null;

  const refreshKeyStatus = useCallback(async () => {
    if (hasConfiguredApiKey()) {
      setHasKey(true);
      return;
    }
    // @ts-ignore - optional AI Studio web bridge
    if (typeof window !== 'undefined' && (window as any).aistudio?.hasSelectedApiKey) {
      try {
        // @ts-ignore
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        setHasKey(Boolean(selected));
        return;
      } catch {
        // Fall through
      }
    }
    setHasKey(false);
  }, []);

  useEffect(() => {
    refreshKeyStatus();
  }, [refreshKeyStatus]);

  useEffect(() => {
    if (!loading && !claimedToday && !hasSeenDailyRewards) {
      const timer = setTimeout(() => {
        setShowDailyRewards(true);
        setHasSeenDailyRewards(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [loading, claimedToday, hasSeenDailyRewards]);

  const handleUpdateTier = async (newTier: SubscriptionTier) => {
    await updateTier(newTier);
    setShowPricing(false);
  };

  useEffect(() => {
    if (!isMasterDeveloper && activeTab === ('management' as any)) {
      setActiveTab(AppTab.CHAT);
    }
  }, [isMasterDeveloper, activeTab]);

  const tabs = [
    { id: AppTab.CHAT, label: 'OmniChat', icon: '✨' },
    { id: AppTab.SEARCH, label: 'Explorer', icon: '🌍' },
    { id: AppTab.CREATIVE, label: 'Creative', icon: '🎨' },
    { id: AppTab.AUDIO, label: 'Voice', icon: '🎙️' },
    { id: AppTab.MUSIC, label: 'Music', icon: '🎵' },
    { id: AppTab.PREVIEWS, label: '20 Apps', icon: '🧩' },
    { id: AppTab.LAW_MEDICAL, label: 'Empire Hub', icon: '🏛️' },
    { id: AppTab.CODE, label: 'Code', icon: '💻' },
    { id: AppTab.HEALTH, label: 'Health', icon: '❤️' },
    ...(isMasterDeveloper ? [{ id: 'management', label: 'Admin', icon: '🛠️' }] : []),
  ];

  if (loading) {
    return (
      <div className="h-[100dvh] w-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] max-h-[100dvh] overflow-hidden bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30">
      {/* Dynamic Background Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-indigo-600/10 blur-[120px] pointer-events-none z-0"></div>

      {/* Responsive Header with Edge-to-Edge Safe Area */}
      <header className="safe-area-top safe-area-x px-3 sm:px-6 pb-2.5 sm:pb-3.5 border-b border-slate-800/60 flex flex-wrap justify-between items-center gap-2 bg-slate-950/85 backdrop-blur-2xl z-40 relative">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-slate-900 border border-amber-500/40 rounded-xl flex items-center justify-center shadow-lg overflow-hidden">
              <img
                src="/icon-192.png"
                alt="Don's Empire"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <h1 className="text-sm sm:text-lg font-black tracking-tight text-white truncate max-w-[170px] sm:max-w-none flex items-center gap-1.5">
                <span className="truncate">Don&apos;s Grounded AI Empire</span>
                {activeBadgeIcon && <span className="text-base sm:text-lg shrink-0" title="Active Badge">{activeBadgeIcon}</span>}
              </h1>
              <span className="hidden md:inline-flex text-[9px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded font-black tracking-widest border border-emerald-500/30">
                v{APP_VERSION}
              </span>
              <span className="hidden lg:inline-flex text-[9px] bg-indigo-500/15 text-indigo-400 px-2 py-0.5 rounded font-black tracking-widest border border-indigo-500/30">
                20/20 APPS
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <button
                type="button"
                onClick={() => setShowPricing(true)}
                className={`text-[9px] px-2 py-0.5 rounded-full uppercase font-black tracking-wider border transition-colors cursor-pointer ${
                  tier === SubscriptionTier.ELITE
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : tier === SubscriptionTier.PRO
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    : tier === SubscriptionTier.BASIC
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
                title="View plans & pricing"
              >
                {tier === SubscriptionTier.FREE ? '3-Day Free Trial' : `${tier} Plan`}
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="hidden sm:inline text-[9px] text-slate-500 hover:text-indigo-400 uppercase tracking-wider font-bold cursor-pointer"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="hidden sm:inline text-[9px] text-slate-500 hover:text-indigo-400 uppercase tracking-wider font-bold cursor-pointer"
              >
                Terms
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {tier !== SubscriptionTier.ELITE && (
            <button
              type="button"
              onClick={() => setShowPricing(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer"
              title="Upgrade Plan"
            >
              <span className="text-[10px] font-black uppercase tracking-wider">Upgrade</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowStore(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 hover:bg-slate-800 transition-all cursor-pointer"
            title="Empire Store"
          >
            <span className="text-xs sm:text-sm">🛒</span>
            <span className="hidden sm:inline text-[10px] font-black text-amber-400 uppercase tracking-wider">Store</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDailyRewards(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 hover:bg-slate-800 transition-all relative cursor-pointer"
            title="Daily Reward Tokens"
          >
            {!claimedToday && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-500 rounded-full"></span>
            )}
            <span className="text-xs sm:text-sm">🪙</span>
            <span className="text-[10px] font-black text-indigo-400">{tokens}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border transition-all relative cursor-pointer ${
              hasKey
                ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
                : 'bg-amber-500/15 border-amber-500/40 hover:bg-amber-500/25 text-amber-300'
            }`}
            title="App Settings & API Key"
          >
            <span className="text-xs sm:text-sm">⚙️</span>
            <span className="text-[10px] font-black uppercase tracking-wider">
              {hasKey ? 'Settings' : 'API Key'}
            </span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              {user.photoURL && (
                <img src={user.photoURL} className="w-7 h-7 rounded-full border border-slate-700" alt="User" />
              )}
              <button
                type="button"
                onClick={logout}
                className="text-[10px] text-slate-400 hover:text-white font-black uppercase tracking-wider px-2 py-1 cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : canUseCloudAuth ? (
            <button
              type="button"
              onClick={signIn}
              className="text-[10px] bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded-full transition-all font-black uppercase tracking-wider text-white cursor-pointer"
            >
              Sign In
            </button>
          ) : null}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative z-10">
        <div className="h-full w-full">
          {activeTab === AppTab.CHAT && (
            <ChatInterface
              tier={tier}
              setShowPricing={setShowPricing}
              onOpenSettings={() => setShowSettings(true)}
            />
          )}
          {activeTab === AppTab.SEARCH && (
            <SearchMapsInterface
              tier={tier}
              setShowPricing={setShowPricing}
              onOpenSettings={() => setShowSettings(true)}
            />
          )}
          {activeTab === AppTab.CREATIVE && (
            <CreativeLab
              tier={tier}
              setShowPricing={setShowPricing}
              onOpenSettings={() => setShowSettings(true)}
            />
          )}
          {activeTab === AppTab.AUDIO && (
            <AudioHub tier={tier} onOpenSettings={() => setShowSettings(true)} />
          )}
          {activeTab === AppTab.MUSIC && <MusicHub tier={tier} />}
          {activeTab === AppTab.PREVIEWS && (
            <SeriesPreview
              tier={tier}
              onOpenSettings={() => setShowSettings(true)}
            />
          )}
          {activeTab === AppTab.LAW_MEDICAL && (
            <LawMedicalHub tier={tier} onOpenSettings={() => setShowSettings(true)} />
          )}
          {activeTab === AppTab.CODE && <CodeSmith tier={tier} />}
          {activeTab === AppTab.HEALTH && (
            <HealthSync tier={tier} onOpenSettings={() => setShowSettings(true)} />
          )}
          {isMasterDeveloper && activeTab === ('management' as any) && <ManagementHub />}
        </div>
      </main>

      {/* Navigation with Edge-to-Edge Safe Area */}
      <nav className="safe-area-bottom safe-area-x border-t border-slate-800/60 bg-slate-950/90 backdrop-blur-2xl pt-2.5 z-40 relative">
        <div className="max-w-3xl mx-auto flex items-center justify-start sm:justify-center gap-4 sm:gap-6 overflow-x-auto px-3 sm:px-6 pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as AppTab)}
              className={`flex-shrink-0 min-w-[56px] flex flex-col items-center gap-1 px-1.5 py-1 transition-all duration-200 relative group cursor-pointer ${
                activeTab === tab.id
                  ? 'text-indigo-400'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {activeTab === tab.id && (
                <div className="absolute -top-2.5 w-7 h-[2px] bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,1)]"></div>
              )}
              <span className={`text-xl sm:text-2xl transition-transform duration-200 ${activeTab === tab.id ? 'scale-110 -translate-y-0.5' : 'group-hover:scale-105'}`}>
                {tab.icon}
              </span>
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {showPricing && (
        <PricingModal
          currentTier={tier}
          onSelectTier={handleUpdateTier}
          onClose={() => setShowPricing(false)}
          onOpenLegal={(doc) => setLegalDoc(doc)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onSaved={refreshKeyStatus}
          onOpenLegal={(doc) => setLegalDoc(doc)}
        />
      )}

      {legalDoc && (
        <LegalModal
          initialDoc={legalDoc}
          onClose={() => setLegalDoc(null)}
        />
      )}

      {showDailyRewards && (
        <DailyRewardsModal onClose={() => setShowDailyRewards(false)} />
      )}

      {showStore && (
        <EmpireStoreModal onClose={() => setShowStore(false)} />
      )}
    </div>
  );
};

export default App;
