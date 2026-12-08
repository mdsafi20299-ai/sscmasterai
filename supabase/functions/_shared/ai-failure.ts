export type AiFailureCode = "workspace_credits_exhausted" | "provider_quota_exhausted" | "provider_credentials_exhausted" | "provider_not_configured" | "rate_limited" | "ai_access_denied" | "ai_unavailable";

/** Only allowlisted codes cross the server boundary; never expose provider messages. */
export function classifyAiFailure(code: unknown): AiFailureCode {
  if (code === "payment_required" || code === "workspace_credits_exhausted") return "workspace_credits_exhausted";
  if (code === "provider_quota_exhausted" || code === "provider_credentials_exhausted" || code === "provider_not_configured") return code;
  if (code === "rate_limited" || code === "rate_limit_exceeded") return "rate_limited";
  if (code === "permission_denied" || code === "ai_access_denied") return "ai_access_denied";
  return "ai_unavailable";
}

export function aiFailureMessage(code: AiFailureCode): string {
  if (code === "provider_quota_exhausted") return "সংরক্ষিত OpenAI কীগুলোর ব্যবহারসীমা বা ব্যালান্স শেষ হয়েছে। অ্যাপের মালিককে OpenAI অ্যাকাউন্টের বিলিং যাচাই করতে হবে; এটি তোমার দৈনিক চ্যাট ক্রেডিটের সীমা নয়।";
  if (code === "provider_credentials_exhausted") return "সংরক্ষিত OpenAI কীগুলো যাচাই করা যায়নি। অ্যাপের মালিককে নিরাপদ সেটিংসে সঠিক কী যোগ করতে হবে।";
  if (code === "provider_not_configured") return "OpenAI-এর কী এখন পাওয়া যাচ্ছে না। অ্যাপের মালিককে নিরাপদ সেটিংস যাচাই করতে হবে।";
  if (code === "workspace_credits_exhausted") return "AI পরিষেবার ক্রেডিট শেষ হওয়ায় উত্তর তৈরি হয়নি। এটি তোমার দৈনিক চ্যাট ক্রেডিটের সীমা নয়; অ্যাপের মালিককে AI পরিষেবার ক্রেডিট যোগ করতে হবে।";
  if (code === "rate_limited") return "AI পরিষেবার অনুরোধের সীমা পূর্ণ হয়েছে। কিছুক্ষণ পরে নিজে আবার চেষ্টা করো।";
  if (code === "ai_access_denied") return "বর্তমান AI মডেল ব্যবহারের অনুমতি পাওয়া যায়নি। অ্যাপের মালিককে AI পরিষেবার অনুমতি যাচাই করতে হবে।";
  return "AI পরিষেবা এখন উত্তর দিতে পারেনি। পরে নিজে আবার চেষ্টা করো।";
}