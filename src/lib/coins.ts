/** SSC Coin ledger (stored on this device) + power multiplier rules. */
export type CoinTx = { at: number; amount: number; reason: string };
const KEY = "ssc_coins_v1";

export const LEVELS = [
  { min: 0, mult: 1.0, name: "🥉 Beginner" },
  { min: 1001, mult: 1.1, name: "🥈 Learner" },
  { min: 5001, mult: 1.25, name: "🥇 Intermediate" },
  { min: 15001, mult: 1.5, name: "💎 Advanced" },
  { min: 50001, mult: 2.0, name: "👑 Expert" },
  { min: 100001, mult: 2.5, name: "🏆 Master" },
  { min: 500001, mult: 3.0, name: "🌟 Legend" },
  { min: 1000001, mult: 5.0, name: "👑 SSC Coin King" },
];

export const levelFor = (coins: number) => [...LEVELS].reverse().find((l) => coins >= l.min)!;

export const getHistory = (): CoinTx[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};
export const getCoins = () => getHistory().reduce((s, t) => s + t.amount, 0);

export const addCoins = (amount: number, reason: string) => {
  const h = [{ at: Date.now(), amount, reason }, ...getHistory()].slice(0, 500);
  localStorage.setItem(KEY, JSON.stringify(h));
  window.dispatchEvent(new Event("ssc-coins"));
};

/** +10 once per calendar day. */
export const claimDailyLogin = () => {
  const today = new Date().toDateString();
  if (localStorage.getItem("ssc_coin_login") === today) return false;
  localStorage.setItem("ssc_coin_login", today);
  addCoins(10, "Daily Login");
  return true;
};

export const rankScore = (exam: number, activity: number, bonus: number, coins: number) =>
  Math.round((exam + activity + bonus) * levelFor(coins).mult);
