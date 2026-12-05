export const COINS_PER_CREDIT = 10;
export const CREDIT_PACKAGE_AMOUNTS = [10, 20, 30, 40, 50, 100, 120, 150, 200] as const;
export const creditMoneyPrice = (credits: number): number | null => {
  switch (credits) {
    case 100: return 20;
    case 120: return 25;
    case 150: return 30;
    case 200: return 35;
    default: return null;
  }
};
export type CreditPackage = { credits: number; coins: number; money: number | null };
export const CREDIT_PACKAGES: CreditPackage[] = CREDIT_PACKAGE_AMOUNTS.map((credits) => ({ credits, coins: credits * COINS_PER_CREDIT, money: creditMoneyPrice(credits) }));
/** Apply Admin-configured coin prices; packages without a valid stored price keep the default. */
export const withCoinPrices = (rows: { credits: number; coins: number }[] | null | undefined): CreditPackage[] => {
  const prices = new Map((rows ?? []).filter((row) => Number.isInteger(row.coins) && row.coins > 0).map((row) => [row.credits, row.coins]));
  return CREDIT_PACKAGES.map((item) => ({ ...item, coins: prices.get(item.credits) ?? item.coins }));
};
