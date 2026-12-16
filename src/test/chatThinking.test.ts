import { describe, expect, it } from "vitest";
import { MINIMUM_THINKING_MS, shouldHoldAnswerReveal } from "@/lib/chatThinking";

 describe("Thinking reveal timing", () => {
  it("holds the visible answer for less than one second only", () => {
    expect(shouldHoldAnswerReveal(999)).toBe(true);
    expect(shouldHoldAnswerReveal(MINIMUM_THINKING_MS)).toBe(false);
  });
});
