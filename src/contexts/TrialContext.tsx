import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isLifetimeFree } from "@/lib/perks";


const TRIAL_DAYS = 3;
const TRIAL_KEY = "ssc_trial_start";

type TrialContextType = {
  trialStart: number;
  daysLeft: number;
  trialActive: boolean;
  isPremium: boolean;
  premiumExpiresAt: string | null;
  hasAccess: boolean;
  showPaywall: boolean;
  requireAccess: () => boolean; // returns true if allowed; false if blocked (paywall opened)
  closePaywall: () => void;
  refreshPremium: () => Promise<void>;
};

const TrialContext = createContext<TrialContextType>({} as any);

export const useTrial = () => useContext(TrialContext);

export const TrialProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [isPremium, setIsPremium] = useState(false);
  const [premiumExpiresAt, setPremiumExpiresAt] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [trialStart] = useState<number>(() => {
    const existing = localStorage.getItem(TRIAL_KEY);
    if (existing) return parseInt(existing, 10);
    const now = Date.now();
    localStorage.setItem(TRIAL_KEY, now.toString());
    return now;
  });

  const lifetimeFree = isLifetimeFree(user?.email);

  const refreshPremium = useCallback(async () => {
    if (!user) {
      setIsPremium(false);
      setPremiumExpiresAt(null);
      return;
    }
    if (isLifetimeFree(user.email)) {
      setIsPremium(true);
      setPremiumExpiresAt(null);
      return;
    }
    const now = new Date().toISOString();
    const [subscriptionResult, coinTrialResult] = await Promise.all([
      supabase.from("subscriptions").select("expires_at")
        .eq("user_id", user.id).eq("status", "active")
        .gte("expires_at", now).order("expires_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("premium_coin_trials").select("expires_at")
        .eq("user_id", user.id).gt("expires_at", now)
        .order("expires_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const expiries = [subscriptionResult.data?.expires_at, coinTrialResult.data?.expires_at]
      .filter((value): value is string => typeof value === "string")
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    const active = expiries[0] ?? null;
    setIsPremium(active !== null);
    setPremiumExpiresAt(active);
  }, [user]);


  useEffect(() => {
    refreshPremium();
  }, [refreshPremium]);

  // Re-check expiry periodically and when the app returns to foreground,
  // so premium locks itself the moment the subscription runs out.
  useEffect(() => {
    const check = () => {
      if (premiumExpiresAt && new Date(premiumExpiresAt) <= new Date()) refreshPremium();
    };
    const id = setInterval(check, 60_000);
    const onVisible = () => { if (document.visibilityState === "visible") refreshPremium(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVisible); };
  }, [premiumExpiresAt, refreshPremium]);


  const elapsedDays = Math.floor((Date.now() - trialStart) / (1000 * 60 * 60 * 24));
  const daysLeft = Math.max(0, TRIAL_DAYS - elapsedDays);
  const trialActive = daysLeft > 0;
  const hasAccess = lifetimeFree || isPremium || trialActive;

  const requireAccess = useCallback(() => {
    if (isPremium || trialActive) return true;
    setShowPaywall(true);
    return false;
  }, [isPremium, trialActive]);

  const closePaywall = useCallback(() => setShowPaywall(false), []);

  return (
    <TrialContext.Provider
      value={{ trialStart, daysLeft, trialActive, isPremium, premiumExpiresAt, hasAccess, showPaywall, requireAccess, closePaywall, refreshPremium }}
    >
      {children}
    </TrialContext.Provider>
  );
};
