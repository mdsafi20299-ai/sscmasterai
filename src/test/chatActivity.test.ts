import { describe, expect, it } from "vitest";
import { isChatHistoryRecallPrompt, shouldCheckSavedHistory } from "@/lib/chatActivity";

describe("chat-history activity gating", () => {
  it("recognizes explicit Bengali and English prior-chat questions", () => {
    expect(isChatHistoryRecallPrompt("আমি আগে কী বলেছিলাম?" )).toBe(true);
    expect(isChatHistoryRecallPrompt("What did we discuss in my last chat?" )).toBe(true);
  });

  it("searches only when saved history is enabled in a normal chat", () => {
    const request = "আমার আগের Project সম্পর্কে বলো";
    expect(shouldCheckSavedHistory(request, "normal", true)).toBe(true);
    expect(shouldCheckSavedHistory(request, "temporary", true)).toBe(false);
    expect(shouldCheckSavedHistory(request, "incognito", true)).toBe(false);
    expect(shouldCheckSavedHistory(request, "normal", false)).toBe(false);
  });
});