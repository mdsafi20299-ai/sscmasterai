import { expect, it } from "vitest";
import { classifyAiFailure } from "../../supabase/functions/_shared/ai-failure";

it("distinguishes workspace payment failure from the learner allowance", () => {
  expect(classifyAiFailure("payment_required")).toBe("workspace_credits_exhausted");
  expect(classifyAiFailure("insufficient_credits")).toBe("ai_unavailable");
});
it("preserves rate limits and permission denials without exposing provider details", () => {
  expect(classifyAiFailure("rate_limited")).toBe("rate_limited");
  expect(classifyAiFailure("permission_denied")).toBe("ai_access_denied");
  expect(classifyAiFailure("private-provider-error-detail")).toBe("ai_unavailable");
});
it("keeps own-provider quota and credential failures separate from workspace payment", () => {
  expect(classifyAiFailure("provider_quota_exhausted")).toBe("provider_quota_exhausted");
  expect(classifyAiFailure("provider_credentials_exhausted")).toBe("provider_credentials_exhausted");
  expect(classifyAiFailure("provider_not_configured")).toBe("provider_not_configured");
});