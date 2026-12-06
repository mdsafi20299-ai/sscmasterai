export const DAILY_FREE_MESSAGE_LIMIT = 10;
export const DAILY_FREE_CREDIT_LIMIT = 100;
export const CREDITS_PER_MESSAGE = 5;
export const VOICE_CREDITS_PER_SESSION = 10;

export const ensureVoiceSessionRequestId = (currentId: string | null, createId: () => string): string => currentId ?? createId();

export type ChatCreditStatus = {
  premium: boolean;
  plan_type: string | null;
  plan_label: string;
  limit: number | null;
  used: number;
  remaining: number | null;
  purchased_remaining?: number;
  messages_used: number;
  message_limit: number | null;
  messages_remaining: number | null;
  credits_per_message: number;
  voice_credits_per_message: number;
  voice_credits_per_session: number;
  message_billing_enabled: boolean;
  voice_billing_enabled: boolean;
  credits_used: number;
  reset_at: string | null;
  allowed?: boolean;
  error?: string | null;
  charged?: number;
};

const nullableNumber = (value: unknown): number | null => {
  if (value === null) return null;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

export const parseChatCreditStatus = (value: unknown): ChatCreditStatus | null => {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.premium !== "boolean" || typeof record.plan_label !== "string") return null;
  if (typeof record.used !== "number") return null;

  const used = record.used;
  const creditsUsed = typeof record.credits_used === "number" ? record.credits_used : used;
  const voiceCreditsPerSession = typeof record.voice_credits_per_session === "number"
    ? record.voice_credits_per_session
    : typeof record.voice_credits_per_message === "number" ? record.voice_credits_per_message : VOICE_CREDITS_PER_SESSION;
  return {
    premium: record.premium,
    plan_type: typeof record.plan_type === "string" ? record.plan_type : null,
    plan_label: record.plan_label,
    limit: nullableNumber(record.limit),
    used,
    remaining: nullableNumber(record.remaining),
    purchased_remaining: typeof record.purchased_remaining === "number" && Number.isFinite(record.purchased_remaining) ? Math.max(0, record.purchased_remaining) : 0,
    messages_used: typeof record.messages_used === "number" ? record.messages_used : 0,
    message_limit: nullableNumber(record.message_limit),
    messages_remaining: nullableNumber(record.messages_remaining),
    credits_per_message: typeof record.credits_per_message === "number" ? record.credits_per_message : CREDITS_PER_MESSAGE,
    voice_credits_per_message: typeof record.voice_credits_per_message === "number" ? record.voice_credits_per_message : voiceCreditsPerSession,
    voice_credits_per_session: voiceCreditsPerSession,
    message_billing_enabled: record.message_billing_enabled !== false,
    voice_billing_enabled: record.voice_billing_enabled !== false,
    credits_used: creditsUsed,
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
/** Credits the user can spend on AI Chat right now: today's free allowance plus purchased credits. Null means no daily limit (Premium). */
export const availableChatCredits = (status: ChatCreditStatus | null): number | null => {
  if (!status) return 0;
  if (status.remaining === null) return null;
  return Math.max(0, status.remaining) + Math.max(0, status.purchased_remaining ?? 0);
};
