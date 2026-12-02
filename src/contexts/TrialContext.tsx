import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isLifetimeFree } from "@/lib/perks";
import { getFreePremiumTrialDaysRemaining } from "@/lib/freePremiumTrial";

type FreeTrialRecord = { started_at: string; expires_at: string };
export type FreeTrialStartStatus = "started" | "already_used" | "premium_active" | "failed";

type TrialContextType = {
  daysLeft: number;
  trialActive: boolean;
  freeTrialUsed: boolean;
  trialLoading: boolean;
  startFreeTrial: () => Promise<FreeTrialStartStatus>;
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
  const [freeTrial, setFreeTrial] = useState<FreeTrialRecord | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null);

  const lifetimeFree = isLifetimeFree(user?.email);

  const refreshPremium = useCallback(async () => {
    if (!user) {
      setIsPremium(false);
      setPremiumExpiresAt(null);
      setFreeTrial(null);
      setTrialLoading(false);
      setResolvedUserId(null);
      return;
    }
    setResolvedUserId(null);
    if (isLifetimeFree(user.email)) {
      setIsPremium(true);
      setPremiumExpiresAt(null);
      setTrialLoading(false);
      setResolvedUserId(user.id);
      return;
    }
    setTrialLoading(true);
    const now = new Date().toISOString();
    const [subscriptionResult, coinTrialResult, freeTrialResult] = await Promise.all([
      supabase.from("subscriptions").select("expires_at")
        .eq("user_id", user.id).eq("status", "active")
        .gte("expires_at", now).order("expires_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("premium_coin_trials").select("expires_at")
        .eq("user_id", user.id).gt("expires_at", now)
        .order("expires_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("free_premium_trials").select("started_at,expires_at")
        .eq("user_id", user.id).maybeSingle(),
    ]);
    const freeTrialRecord = freeTrialResult.data;
    setFreeTrial(freeTrialRecord);
    const expiries = [subscriptionResult.data?.expires_at, coinTrialResult.data?.expires_at, freeTrialRecord?.expires_at]
      .filter((value): value is string => typeof value === "string")
      .filter((value) => new Date(value).getTime() > Date.now())
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    const active = expiries[0] ?? null;
    setIsPremium(active !== null);
    setPremiumExpiresAt(active);
    setResolvedUserId(user.id);
    setTrialLoading(false);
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


  const daysLeft = getFreePremiumTrialDaysRemaining(freeTrial?.expires_at ?? null);
  const trialActive = daysLeft > 0;
  const freeTrialUsed = freeTrial !== null;
  const hasAccess = lifetimeFree || isPremium || trialActive;
  const premiumStatusLoading = trialLoading || Boolean(user && resolvedUserId !== user.id);

  const startFreeTrial = useCallback(async (): Promise<FreeTrialStartStatus> => {
    if (!user) return "failed";
    setTrialLoading(true);
    const { data, error } = await supabase.rpc("start_free_premium_trial");
    if (error || typeof data !== "object" || data === null || Array.isArray(data) || !("status" in data)) {
      setTrialLoading(false);
      return "failed";
    }
    const status = data.status;
    await refreshPremium();
    if (status === "started" || status === "already_used" || status === "premium_active") return status;
    return "failed";
  }, [refreshPremium, user]);

  const requireAccess = useCallback(() => {
    if (premiumStatusLoading) return false;
    if (isPremium || trialActive) return true;
    setShowPaywall(true);
    return false;
  }, [isPremium, premiumStatusLoading, trialActive]);

  const closePaywall = useCallback(() => setShowPaywall(false), []);

  return (
    <TrialContext.Provider
      value={{ daysLeft, trialActive, freeTrialUsed, trialLoading: premiumStatusLoading, startFreeTrial, isPremium, premiumExpiresAt, hasAccess, showPaywall, requireAccess, closePaywall, refreshPremium }}
    >
      {children}
    </TrialContext.Provider>
  );
};
