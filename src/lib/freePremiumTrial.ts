export const FREE_PREMIUM_TRIAL_DAYS = 1;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const getFreePremiumTrialDaysRemaining = (expiresAt: string | null, nowMs = Date.now()): number => {
  if (!expiresAt) return 0;
  const expiryMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiryMs) || expiryMs <= nowMs) return 0;
  return Math.ceil((expiryMs - nowMs) / DAY_IN_MS);
};