import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type MasterCoinTransaction = {
  id: string;
  amount: number;
  reason: string;
  transaction_type: string;
  created_at: string;
};

export type MasterCoinSummary = {
  balance: number;
  earned: number;
  spent: number;
  pendingRewards: number;
  transactions: MasterCoinTransaction[];
  claims: Array<{ id: string; activity_key: string; reference_id: string; coin_amount: number; status: string; reason: string | null; created_at: string }>;
  redemptions: Array<{ id: string; title: string; coin_cost: number; status: string; created_at: string }>;
};

const isRecord = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeNumber = (value: Json | undefined) => typeof value === "number" && Number.isFinite(value) ? value : 0;
const safeString = (value: Json | undefined) => typeof value === "string" ? value : "";

export const parseMasterCoinSummary = (value: Json): MasterCoinSummary => {
  if (!isRecord(value)) return { balance: 0, earned: 0, spent: 0, pendingRewards: 0, transactions: [], claims: [], redemptions: [] };
  const transactions = Array.isArray(value.recent_transactions) ? value.recent_transactions.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    return [{
      id: safeString(entry.id), amount: safeNumber(entry.amount), reason: safeString(entry.reason),
      transaction_type: safeString(entry.transaction_type), created_at: safeString(entry.created_at),
    }];
  }) : [];
  const claims = Array.isArray(value.reward_claims) ? value.reward_claims.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    return [{
      id: safeString(entry.id), activity_key: safeString(entry.activity_key), reference_id: safeString(entry.reference_id),
      coin_amount: safeNumber(entry.coin_amount), status: safeString(entry.status),
      reason: typeof entry.reason === "string" ? entry.reason : null, created_at: safeString(entry.created_at),
    }];
  }) : [];
  const redemptions = Array.isArray(value.redemptions) ? value.redemptions.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    return [{
      id: safeString(entry.id), title: safeString(entry.title), coin_cost: safeNumber(entry.coin_cost),
      status: safeString(entry.status), created_at: safeString(entry.created_at),
    }];
  }) : [];
  return {
    balance: safeNumber(value.balance), earned: safeNumber(value.earned), spent: safeNumber(value.spent),
    pendingRewards: safeNumber(value.pending_rewards), transactions, claims, redemptions,
  };
};

export const fetchMasterCoinSummary = async () => {
  const { data, error } = await supabase.rpc("get_my_master_coin_summary");
  if (error) throw error;
  return parseMasterCoinSummary(data);
};

export const signedMasterCoinAmount = (transaction: Pick<MasterCoinTransaction, "amount" | "transaction_type">) =>
  ["premium_trial", "master_coin_redemption", "credit_purchase"].includes(transaction.transaction_type)
    ? -Math.abs(transaction.amount)
    : transaction.amount;