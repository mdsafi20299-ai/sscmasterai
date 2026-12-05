export const COINS_PER_CREDIT = 10;
export const CREDIT_PACKAGE_AMOUNTS = [10, 20, 50, 100, 120, 150, 200] as const;
export const creditMoneyPrice = (credits: number): number | null => {
  switch (credits) {
    case 100: return 20;
    case 120: return 25;
    case 150: return 30;
    case 200: return 35;
    default: return null;
  }
};
export const CREDIT_PACKAGES = CREDIT_PACKAGE_AMOUNTS.map((credits) => ({ credits, coins: credits * COINS_PER_CREDIT, money: creditMoneyPrice(credits) }));