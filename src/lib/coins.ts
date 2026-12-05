import { supabase } from "@/integrations/supabase/client";

/** Server-owned SSC Coin wallet summary. */
export type CoinTx = { id: string; created_at: string; amount: number; reason: string; transaction_type: string };
export type CoinWallet = { balance: number; history: CoinTx[]; transactionCount: number };

export const signedCoinTransactionAmount = (transaction: Pick<CoinTx, "amount" | "transaction_type">) =>
  transaction.transaction_type === "premium_trial" || transaction.transaction_type === "credit_purchase" ? -Math.abs(transaction.amount) : transaction.amount;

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

export const levelFor = (coins: number) => [...LEVELS].reverse().find((level) => coins >= level.min) ?? LEVELS[0];

export const fetchCoinWallet = async (): Promise<CoinWallet | null> => {
  const [wallet, transactions] = await Promise.all([
    supabase.from("coin_wallets").select("balance").maybeSingle(),
    supabase.from("coin_transactions").select("id,amount,reason,created_at,transaction_type", { count: "exact" }).order("created_at", { ascending: false }).limit(15),
  ]);
  if (wallet.error || transactions.error) return null;
  return {
    balance: wallet.data?.balance ?? 0,
    history: transactions.data ?? [],
    transactionCount: transactions.count ?? 0,
  };
};

/** The database grants one 10-coin reward per authenticated account and Dhaka day. */
export const claimDailyLogin = async () => {
  const { data, error } = await supabase.rpc("claim_daily_coin_reward");
  if (error) return false;
  if (data) window.dispatchEvent(new Event("ssc-coins"));
  return data === true;
};

export const rankScore = (exam: number, activity: number, bonus: number, coins: number) =>
  Math.round((exam + activity + bonus) * levelFor(coins).mult);
