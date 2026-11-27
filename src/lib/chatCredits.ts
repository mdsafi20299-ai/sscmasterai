export const DAILY_FREE_CHARACTER_LIMIT = 50;

export type ChatCreditStatus = {
  premium: boolean;
  plan_type: string | null;
  plan_label: string;
  limit: number | null;
  used: number;
  remaining: number | null;
  reset_at: string | null;
  allowed?: boolean;
  error?: string | null;
  charged?: number;
};

const nullableNumber = (value: unknown): number | null => {
  if (value === null) return null;
  return typeof value === "number" ? value : null;
};

export const parseChatCreditStatus = (value: unknown): ChatCreditStatus | null => {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.premium !== "boolean" || typeof record.plan_label !== "string") return null;
  if (typeof record.used !== "number") return null;

  return {
    premium: record.premium,
    plan_type: typeof record.plan_type === "string" ? record.plan_type : null,
    plan_label: record.plan_label,
    limit: nullableNumber(record.limit),
    used: record.used,
    remaining: nullableNumber(record.remaining),
    reset_at: typeof record.reset_at === "string" ? record.reset_at : null,
    allowed: typeof record.allowed === "boolean" ? record.allowed : undefined,
    error: typeof record.error === "string" ? record.error : null,
    charged: typeof record.charged === "number" ? record.charged : undefined,
  };
};

export const parseChatCreditHeader = (headers: Headers): ChatCreditStatus | null => {
  const encoded = headers.get("X-Chat-Credit-Status");
  if (!encoded) return null;
  try {
    return parseChatCreditStatus(JSON.parse(decodeURIComponent(encoded)));
  } catch {
    return null;
  }
};