import { describe, expect, it } from "vitest";
import { canShowAssistantResponseActions } from "@/lib/chatMessageActions";

describe("completed AI response actions", () => {
  it("shows actions for a completed assistant answer", () => {
    expect(canShowAssistantResponseActions({ role: "assistant", content: "বাস্তব উত্তর", outcomeStatus: "complete" })).toBe(true);
  });

  it("hides successful-answer actions for failed or partial output", () => {
    expect(canShowAssistantResponseActions({ role: "assistant", content: "429 rate limit", outcomeStatus: "failed" })).toBe(false);
    expect(canShowAssistantResponseActions({ role: "assistant", content: "আংশিক উত্তর", outcomeStatus: "partial" })).toBe(false);
  });

  it("does not show assistant actions on user messages or empty placeholders", () => {
    expect(canShowAssistantResponseActions({ role: "user", content: "প্রশ্ন" })).toBe(false);
    expect(canShowAssistantResponseActions({ role: "assistant", content: "  " })).toBe(false);
  });
});