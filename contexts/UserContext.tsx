
import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, googleProvider, db, isFirebaseConfigured } from '../services/firebase';
import { SubscriptionTier } from '../types';

interface UserContextType {
  user: User | null;
  tier: SubscriptionTier;
  loading: boolean;
  isConfigured: boolean;
  canUseCloudAuth: boolean;
  taskCount: number;
  tokens: number;
  consecutiveLogins: number;
  claimedToday: boolean;
  ownedItems: string[];
  activeBadge: string | null;
  healthMetrics: { label: string; value: string; unit: string; trend: 'up' | 'down' | 'stable' }[];
  isMasterDeveloper: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  updateTier: (newTier: SubscriptionTier) => Promise<void>;
  unlockElite: (secret?: string) => Promise<boolean>;
  startEliteAccess: () => Promise<void>;
  incrementTaskCount: () => void;
  claimDailyReward: () => Promise<void>;
  purchaseItem: (itemId: string, cost: number, type: 'badge' | 'perk') => Promise<boolean>;
  addTokens: (amount: number) => Promise<void>;
  equipBadge: (itemId: string) => Promise<void>;
  resetAll: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const VALID_TIERS: ReadonlyArray<SubscriptionTier> = [
  SubscriptionTier.FREE,
  SubscriptionTier.BASIC,
  SubscriptionTier.PRO,
  SubscriptionTier.ELITE,
];

const parseAdminEmails = (): string[] => {
  const raw = typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_ADMIN_EMAILS || '') : '';
  return raw
    .split(',')
    .map((e: string) => e.trim().toLowerCase())
    .filter(Boolean);
};

const isAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allowlist = parseAdminEmails();
  return allowlist.includes(normalized);
};

const isValidTier = (value: string | null): value is SubscriptionTier => {
  return value !== null && VALID_TIERS.includes(value as SubscriptionTier);
};

const clearLegacyMasterGrantIfPresent = () => {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem('empire_master_developer') === 'true') {
      localStorage.removeItem('empire_master_developer');
      localStorage.removeItem('empire_tier');
      localStorage.removeItem('empire_tokens');
      localStorage.removeItem('empire_owned_items');
      localStorage.removeItem('empire_active_badge');
    }
  } catch {
    // Ignore storage access errors in restricted WebViews
  }
};

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clean up legacy auto-granted localStorage privilege before reading initial state
  clearLegacyMasterGrantIfPresent();

  const [user, setUser] = useState<User | null>(null);
  const [tier, setTier] = useState<SubscriptionTier>(() => {
    if (typeof window !== 'undefined') {
      const savedTier = localStorage.getItem('empire_tier');
      if (isValidTier(savedTier)) {
        return savedTier;
      }
    }
    return SubscriptionTier.FREE;
  });
  const [isMasterDeveloper, setIsMasterDeveloper] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [taskCount, setTaskCount] = useState(0);
  const [tokens, setTokens] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = parseInt(localStorage.getItem('empire_tokens') || '', 10);
      return Number.isFinite(saved) && saved >= 0 ? saved : 3;
    }
    return 3;
  });
  const [consecutiveLogins, setConsecutiveLogins] = useState(0);
  const [lastLoginDate, setLastLoginDate] = useState<string | null>(null);
  const [claimedToday, setClaimedToday] = useState(false);
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [activeBadge, setActiveBadge] = useState<string | null>(null);
  const [healthMetrics, setHealthMetrics] = useState([
    { label: 'Heart Rate', value: '72', unit: 'bpm', trend: 'stable' as const },
    { label: 'Sleep', value: '7.5', unit: 'hrs', trend: 'up' as const },
    { label: 'Steps', value: '8,432', unit: 'steps', trend: 'up' as const },
    { label: 'Hydration', value: '1.2', unit: 'L', trend: 'down' as const },
  ]);

  useEffect(() => {
    clearLegacyMasterGrantIfPresent();
    // LocalStorage initialization for non-Firebase / unauthenticated sessions (no automatic Elite or Admin grant)
    const savedTier = localStorage.getItem('empire_tier');
    const activeTier = isValidTier(savedTier) ? savedTier : SubscriptionTier.FREE;
    setTier(activeTier);
    setIsMasterDeveloper(false);

    const parsedTokens = parseInt(localStorage.getItem('empire_tokens') || '', 10);
    const localTokens = Number.isFinite(parsedTokens) && parsedTokens >= 0 ? parsedTokens : 3;
    const localConsecutive = parseInt(localStorage.getItem('empire_consecutive') || '0', 10) || 0;
    const localLastLogin = localStorage.getItem('empire_last_login');
    let localOwned: string[] = [];
    try {
      const stored = localStorage.getItem('empire_owned_items');
      if (stored && stored !== 'undefined') {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) localOwned = parsed;
      }
    } catch (e) {
      console.error("Failed to parse owned items", e);
    }
    const localBadge = localStorage.getItem('empire_active_badge') || null;
    
    const today = new Date().toISOString().split('T')[0];
    
    let currentConsecutive = localConsecutive;
    let isClaimed = false;

    if (localLastLogin === today) {
      isClaimed = true;
    } else if (localLastLogin) {
      const lastDate = new Date(localLastLogin);
      const currentDate = new Date(today);
      const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        currentConsecutive = 0;
      }
    }

    setTokens(localTokens);
    setConsecutiveLogins(currentConsecutive);
    setLastLoginDate(localLastLogin);
    setClaimedToday(isClaimed);
    setOwnedItems(localOwned);
    setActiveBadge(localBadge);

    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    let unsubscribeDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = null;
      }

      setUser(currentUser);
      const adminByEmail = isAdminEmail(currentUser?.email);
      
      if (currentUser && db) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        
        try {
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const data = userDoc.data();
            const isMaster = adminByEmail || data.isMasterDeveloper === true;
            const currentTier = isMaster
              ? SubscriptionTier.ELITE
              : (isValidTier(data.tier) ? data.tier : SubscriptionTier.FREE);
            
            setTier(currentTier);
            setIsMasterDeveloper(isMaster);
            
            const dbTokens = isMaster ? 99999 : (typeof data.tokens === 'number' ? data.tokens : 3);
            const dbConsecutive = data.consecutiveLogins || 1;
            const dbLastLogin = data.lastLoginDate || null;
            const dbOwned = Array.isArray(data.ownedItems)
              ? data.ownedItems
              : (isMaster ? ['badge_founder', 'badge_ai_master', 'badge_elite_patron'] : []);
            const dbBadge = data.activeBadge || (isMaster ? 'badge_founder' : null);
            
            setTokens(dbTokens);
            setConsecutiveLogins(dbConsecutive);
            setLastLoginDate(dbLastLogin);
            setClaimedToday(dbLastLogin === today);
            setOwnedItems(dbOwned);
            setActiveBadge(dbBadge);
          } else {
            const initialTier = adminByEmail ? SubscriptionTier.ELITE : SubscriptionTier.FREE;
            const initialTokens = adminByEmail ? 99999 : 3;
            const initialOwned = adminByEmail ? ['badge_founder', 'badge_ai_master', 'badge_elite_patron'] : [];
            const initialBadge = adminByEmail ? 'badge_founder' : null;

            await setDoc(userDocRef, {
              email: currentUser.email,
              tier: initialTier,
              isMasterDeveloper: adminByEmail,
              createdAt: new Date().toISOString(),
              tokens: initialTokens,
              consecutiveLogins: 1,
              lastLoginDate: today,
              ownedItems: initialOwned,
              activeBadge: initialBadge
            });
            setTier(initialTier);
            setTokens(initialTokens);
            setIsMasterDeveloper(adminByEmail);
            setConsecutiveLogins(1);
            setClaimedToday(true);
            setOwnedItems(initialOwned);
            setActiveBadge(initialBadge);
          }
        } catch (error) {
          console.error("Error fetching or creating user doc:", error);
          if (adminByEmail) {
            setTier(SubscriptionTier.ELITE);
            setTokens(99999);
            setIsMasterDeveloper(true);
          } else {
            setTier(SubscriptionTier.FREE);
            setTokens(3);
            setIsMasterDeveloper(false);
          }
        }

        // Real-time listener (properly cleaned up on auth change or unmount)
        unsubscribeDoc = onSnapshot(userDocRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            const isMaster = adminByEmail || data.isMasterDeveloper === true;
            setIsMasterDeveloper(isMaster);
            setTier(isMaster ? SubscriptionTier.ELITE : (isValidTier(data.tier) ? data.tier : SubscriptionTier.FREE));
            if (typeof data.tokens === 'number' || isMaster) {
              setTokens(isMaster ? 99999 : data.tokens);
            }
            if (Array.isArray(data.ownedItems)) setOwnedItems(data.ownedItems);
            if (data.activeBadge !== undefined) setActiveBadge(data.activeBadge);
          }
        }, (error) => {
          console.error("Firestore listener error:", error);
        });

        setLoading(false);
      } else {
        setTier(SubscriptionTier.FREE);
        setTokens(3);
        setIsMasterDeveloper(false);
        setOwnedItems([]);
        setActiveBadge(null);
        setLoading(false);
      }
    });

    return () => {
      if (unsubscribeDoc) unsubscribeDoc();
      unsubscribeAuth();
    };
  }, []);

  const isNativeWebView =
    typeof window !== 'undefined' &&
    Boolean((window as any).Capacitor?.isNativePlatform?.());

  const canUseCloudAuth = Boolean(isFirebaseConfigured && auth && googleProvider && !isNativeWebView);

  const signIn = async () => {
    if (!canUseCloudAuth || !auth || !googleProvider) {
      // Degrade cleanly to local profile mode in Capacitor / Fire OS WebViews or when Firebase is unconfigured
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.warn("Cloud sign-in unavailable; continuing with local profile:", error);
    }
  };

  const logout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setIsMasterDeveloper(false);
      setTier(SubscriptionTier.FREE);
      setTokens(3);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('empire_master_developer');
        localStorage.removeItem('empire_tier');
      }
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  const updateTier = async (newTier: SubscriptionTier) => {
    setTier(newTier);
    if (typeof window !== 'undefined') {
      localStorage.setItem('empire_tier', newTier);
    }
    if (user && db) {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { tier: newTier }, { merge: true });
      } catch (error) {
        console.error("Update tier error", error);
      }
    }
  };

  const grantMasterEliteState = async () => {
    setTier(SubscriptionTier.ELITE);
    setIsMasterDeveloper(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('empire_tier', SubscriptionTier.ELITE);
      if (tokens < 10000) {
        setTokens(99999);
        localStorage.setItem('empire_tokens', '99999');
      }
      if (!ownedItems.includes('badge_founder')) {
        const newOwned = Array.from(new Set([...ownedItems, 'badge_founder', 'badge_ai_master', 'badge_elite_patron']));
        setOwnedItems(newOwned);
        localStorage.setItem('empire_owned_items', JSON.stringify(newOwned));
      }
    }
    if (user && db) {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { 
          tier: SubscriptionTier.ELITE, 
          isMasterDeveloper: true,
          tokens: 99999 
        }, { merge: true });
      } catch (e) {
        console.error("Firestore elite sync error:", e);
      }
    }
  };

  const startEliteAccess = async () => {
    if (!isMasterDeveloper && !isAdminEmail(user?.email)) {
      console.warn("startEliteAccess blocked: user is not an authorized master developer.");
      return;
    }
    await grantMasterEliteState();
  };

  const unlockElite = async (secret?: string): Promise<boolean> => {
    if (isMasterDeveloper || isAdminEmail(user?.email)) {
      await grantMasterEliteState();
      return true;
    }
    const configuredCode = typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_MASTER_UNLOCK_CODE || '').trim() : '';
    const provided = (secret || '').trim();
    if (!configuredCode || !provided || provided !== configuredCode) {
      return false;
    }
    await grantMasterEliteState();
    return true;
  };

  const incrementTaskCount = () => {
    setTaskCount(prev => prev + 1);
  };

  const claimDailyReward = async () => {
    if (claimedToday) return;

    const today = new Date().toISOString().split('T')[0];
    const newConsecutive = consecutiveLogins + 1;
    
    // Calculate reward
    let reward = newConsecutive * 10;
    if (newConsecutive % 7 === 0) reward += 100; // Weekly bonus
    if (newConsecutive % 30 === 0) reward += 500; // Monthly bonus

    const newTokens = tokens + reward;

    setTokens(newTokens);
    setConsecutiveLogins(newConsecutive);
    setLastLoginDate(today);
    setClaimedToday(true);

    if (user && db) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        tokens: newTokens,
        consecutiveLogins: newConsecutive,
        lastLoginDate: today
      }, { merge: true });
    } else {
      // LocalStorage fallback
      localStorage.setItem('empire_tokens', newTokens.toString());
      localStorage.setItem('empire_consecutive', newConsecutive.toString());
      localStorage.setItem('empire_last_login', today);
    }
  };

  const purchaseItem = async (itemId: string, cost: number, type: 'badge' | 'perk'): Promise<boolean> => {
    const currentOwned = ownedItems || [];
    if (tokens < cost) return false;
    if (type === 'badge' && currentOwned.includes(itemId)) return false;

    const newTokens = tokens - cost;
    let newOwned = [...currentOwned];
    let newConsecutive = consecutiveLogins;

    if (type === 'badge') {
      newOwned.push(itemId);
    } else if (itemId === 'perk_streak_repair') {
      newConsecutive += 1; // Artificially boost streak
    }

    setTokens(newTokens);
    if (type === 'badge') setOwnedItems(newOwned);
    if (itemId === 'perk_streak_repair') setConsecutiveLogins(newConsecutive);

    if (user && db) {
      const userDocRef = doc(db, 'users', user.uid);
      const updateData: any = { tokens: newTokens };
      if (type === 'badge') updateData.ownedItems = newOwned;
      if (itemId === 'perk_streak_repair') updateData.consecutiveLogins = newConsecutive;
      await setDoc(userDocRef, updateData, { merge: true });
    } else {
      localStorage.setItem('empire_tokens', newTokens.toString());
      if (type === 'badge') localStorage.setItem('empire_owned_items', JSON.stringify(newOwned));
      if (itemId === 'perk_streak_repair') localStorage.setItem('empire_consecutive', newConsecutive.toString());
    }
    return true;
  };

  const equipBadge = async (itemId: string) => {
    const currentOwned = ownedItems || [];
    if (!currentOwned.includes(itemId)) return;
    
    // Toggle off if already active
    const newBadge = activeBadge === itemId ? null : itemId;
    setActiveBadge(newBadge);

    if (user && db) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { activeBadge: newBadge }, { merge: true });
    } else {
      if (newBadge) {
        localStorage.setItem('empire_active_badge', newBadge);
      } else {
        localStorage.removeItem('empire_active_badge');
      }
    }
  };

  const addTokens = async (amount: number) => {
    const newTokens = tokens + amount;
    setTokens(newTokens);
    if (user && db) {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { tokens: newTokens }, { merge: true });
      } catch (err) {
        console.error("Failed to add tokens to firestore", err);
      }
    } else {
      localStorage.setItem('empire_tokens', newTokens.toString());
    }
  };

  const resetAll = async () => {
    setTaskCount(0);
    setTokens(0);
    setConsecutiveLogins(0);
    setClaimedToday(false);
    setOwnedItems([]);
    setActiveBadge(null);
    setHealthMetrics([
      { label: 'Heart Rate', value: '72', unit: 'bpm', trend: 'stable' as const },
      { label: 'Sleep', value: '7.5', unit: 'hrs', trend: 'up' as const },
      { label: 'Steps', value: '8,432', unit: 'steps', trend: 'up' as const },
      { label: 'Hydration', value: '1.2', unit: 'L', trend: 'down' as const },
    ]);
    
    localStorage.removeItem('empire_tokens');
    localStorage.removeItem('empire_consecutive');
    localStorage.removeItem('empire_last_login');
    localStorage.removeItem('empire_owned_items');
    localStorage.removeItem('empire_active_badge');
    localStorage.removeItem('empire_task_count');
    localStorage.removeItem('empire_tier');
    localStorage.removeItem('empire_master_developer');

    if (user && db) {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        taskCount: 0,
        tokens: 0,
        consecutiveLogins: 0,
        lastLoginDate: null,
        ownedItems: [],
        activeBadge: null,
        tier: SubscriptionTier.FREE
      }, { merge: true });
    }
  };

  return (
    <UserContext.Provider value={{ 
      user, 
      tier, 
      loading, 
      isConfigured: isFirebaseConfigured,
      canUseCloudAuth,
      taskCount,
      tokens,
      consecutiveLogins,
      claimedToday,
      ownedItems,
      activeBadge,
      healthMetrics,
      isMasterDeveloper,
      signIn, 
      logout, 
      updateTier,
      unlockElite,
      startEliteAccess,
      incrementTaskCount,
      claimDailyReward,
      purchaseItem,
      addTokens,
      equipBadge,
      resetAll
    }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
