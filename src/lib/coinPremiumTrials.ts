export const COIN_PREMIUM_TRIALS = [
  { coins: 500, durationMinutes: 30, title: "৩০ মিনিট Premium", label: "500 Coins" },
  { coins: 1000, durationMinutes: 60, title: "১ ঘণ্টা Premium", label: "1,000 Coins" },
] as const;

export type CoinPremiumTrialPackage = (typeof COIN_PREMIUM_TRIALS)[number];

export const getCoinPremiumTrialPackage = (coins: number): CoinPremiumTrialPackage | null =>
  COIN_PREMIUM_TRIALS.find((item) => item.coins === coins) ?? null;