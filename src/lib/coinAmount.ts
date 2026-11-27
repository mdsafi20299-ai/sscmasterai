export const MAX_COIN_GRANT = 1_000_000;

export const parseCoinGrantAmount = (value: string | number): number | null => {
  if (typeof value === "string" && value.trim() === "") return null;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(amount) && amount >= 1 && amount <= MAX_COIN_GRANT ? amount : null;
};