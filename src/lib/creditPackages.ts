export const COINS_PER_CREDIT = 10;
export const CREDIT_PACKAGE_AMOUNTS = [10, 20, 50, 100, 120, 150, 200] as const;
export const CREDIT_PACKAGES = CREDIT_PACKAGE_AMOUNTS.map((credits) => ({ credits, coins: credits * COINS_PER_CREDIT }));