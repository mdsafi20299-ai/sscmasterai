export type AiModelExecution = {
  status: string;
  created_at: string;
  latency_ms: number | null;
  error_code: string | null;
};

export type AiModelHealth = {
  latestStatus: "healthy" | "failed" | "untested";
  latest: AiModelExecution | null;
  lastSuccess: AiModelExecution | null;
  lastFailure: AiModelExecution | null;
};

export const deriveAiModelHealth = (runs: readonly AiModelExecution[]): AiModelHealth => {
  const recent = [...runs].sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at));
  const latest = recent[0] ?? null;
  return {
    latestStatus: latest?.status === "completed" ? "healthy" : latest?.status === "failed" ? "failed" : "untested",
    latest,
    lastSuccess: recent.find((run) => run.status === "completed") ?? null,
    lastFailure: recent.find((run) => run.status === "failed") ?? null,
  };
};

export const safeAiModelErrorLabel = (errorCode: string | null) => {
  if (errorCode === "rate_limited" || errorCode === "rate_limit_exceeded") return "AI অনুরোধের সীমা পূর্ণ";
  if (errorCode === "provider_quota_exhausted") return "Provider ব্যবহারসীমা শেষ";
  if (errorCode === "provider_credentials_exhausted") return "Credential যাচাই ব্যর্থ";
  if (errorCode === "provider_not_configured") return "Provider সংযুক্ত নয়";
  if (errorCode === "workspace_credits_exhausted") return "Workspace AI balance শেষ";
  return "অনুরোধ সম্পন্ন হয়নি";
};

export const formatAiModelTimestamp = (timestamp: string | null) =>
  timestamp ? new Date(timestamp).toLocaleString("bn-BD", { dateStyle: "short", timeStyle: "short" }) : "এখনও নেই";