import { describe, expect, it, vi } from "vitest";
import { classifyPromptGeneratorFailure, getOrStartAutomaticPrompt } from "@/pages/PromptGeneratorPage";

describe("classifyPromptGeneratorFailure", () => {
  it("keeps authentication and credit failures distinct", () => {
    expect(classifyPromptGeneratorFailure(401)).toBe("login_required");
    expect(classifyPromptGeneratorFailure(402)).toBe("insufficient_credits");
  });

  it("reports provider rate limiting separately from other failures", () => {
    expect(classifyPromptGeneratorFailure(429)).toBe("rate_limited");
    expect(classifyPromptGeneratorFailure(500)).toBe("unavailable");
  });

  it("shares one automatic request across duplicate mounts", async () => {
    vi.useFakeTimers();
    try {
      const request = vi.fn().mockResolvedValue("generated result");
      const first = getOrStartAutomaticPrompt("prompt-66-dedup-test", request);
      const second = getOrStartAutomaticPrompt("prompt-66-dedup-test", request);

      expect(second).toBe(first);
      expect(request).toHaveBeenCalledTimes(1);
      await expect(first).resolves.toBe("generated result");
      await Promise.resolve();
      vi.runOnlyPendingTimers();
    } finally {
      vi.useRealTimers();
    }
  });
});