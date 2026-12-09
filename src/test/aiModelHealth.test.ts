import { describe, expect, it } from "vitest";
import { deriveAiModelHealth, safeAiModelErrorLabel } from "@/lib/aiModelHealth";

const run = (status: string, created_at: string, latency_ms: number | null = null, error_code: string | null = null) => ({
  status,
  created_at,
  latency_ms,
  error_code,
});

describe("AI model request health", () => {
  it("does not report a model healthy without a completed real execution", () => {
    expect(deriveAiModelHealth([]).latestStatus).toBe("untested");
    expect(deriveAiModelHealth([run("failed", "2026-12-09T08:00:00Z", null, "rate_limited")]).latestStatus).toBe("failed");
  });

  it("uses the newest real execution while retaining the last success and failure", () => {
    const health = deriveAiModelHealth([
      run("completed", "2026-12-09T08:01:00Z", 900),
      run("failed", "2026-12-09T08:02:00Z", null, "rate_limited"),
    ]);
    expect(health.latestStatus).toBe("failed");
    expect(health.lastSuccess?.latency_ms).toBe(900);
    expect(health.lastFailure?.error_code).toBe("rate_limited");
  });

  it("normalizes unknown provider errors to a safe label", () => {
    expect(safeAiModelErrorLabel("private-provider-detail")).toBe("অনুরোধ সম্পন্ন হয়নি");
  });
});