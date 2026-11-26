import { logger } from "./logger";

/** Stable error codes used across the app. */
export type ErrorCode =
  | "network"
  | "rate_limited"
  | "payment_required"
  | "unauthorized"
  | "not_configured"
  | "permission_denied"
  | "unknown";

export class AppError extends Error {
  code: ErrorCode;
  status?: number;
  constructor(code: ErrorCode, message: string, status?: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

/** Map an HTTP status to a typed AppError. */
export const fromStatus = (status: number, fallback = "Request failed"): AppError => {
  if (status === 429) return new AppError("rate_limited", "Too many requests", status);
  if (status === 402) return new AppError("payment_required", "Credits exhausted", status);
  if (status === 401 || status === 403) return new AppError("unauthorized", "Not authorized", status);
  if (status === 501) return new AppError("not_configured", "Feature not configured", status);
  return new AppError("unknown", fallback, status);
};

export const toAppError = (e: unknown): AppError => {
  if (e instanceof AppError) return e;
  if (e instanceof TypeError) return new AppError("network", "Network unavailable");
  return new AppError("unknown", e instanceof Error ? e.message : String(e));
};

/** User-facing message per error code, per language. */
const MESSAGES: Record<ErrorCode, { bn: string; en: string }> = {
  network: { bn: "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। আবার চেষ্টা করো।", en: "No internet connection. Please try again." },
  rate_limited: { bn: "অনেক বেশি অনুরোধ — একটু পরে চেষ্টা করো।", en: "Too many requests — try again shortly." },
  payment_required: { bn: "AI ক্রেডিট শেষ। Premium আপগ্রেড করো।", en: "AI credits exhausted. Please upgrade." },
  unauthorized: { bn: "অনুমতি নেই। আবার লগইন করো।", en: "Not authorized. Please sign in again." },
  not_configured: { bn: "এই ফিচারটি এখনো কনফিগার করা হয়নি।", en: "This feature is not configured yet." },
  permission_denied: { bn: "ডিভাইস অনুমতি দেওয়া হয়নি।", en: "Device permission was denied." },
  unknown: { bn: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করো।", en: "Something went wrong. Please try again." },
};

export const errorMessage = (e: unknown, lang: string = "bn"): string => {
  const err = toAppError(e);
  const m = MESSAGES[err.code];
  return lang === "bn" ? m.bn : m.en;
};

/**
 * Centralized handler: logs structurally and returns a localized message
 * the caller can show in a toast.
 */
export const handleError = (scope: string, e: unknown, lang: string = "bn"): string => {
  const err = toAppError(e);
  logger.error(scope, err.message, { code: err.code, status: err.status });
  return errorMessage(err, lang);
};
