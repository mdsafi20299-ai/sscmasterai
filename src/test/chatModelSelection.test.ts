import { describe, expect, it } from "vitest";
import { isQuickChatQuestion, shouldUseAllModels } from "@/lib/chatModelSelection";

describe("explicit AI model selection", () => {
  it("routes All Model to collaboration", () => {
    expect(shouldUseAllModels(true)).toBe(true);
  });
  it("routes a single selected model to the single-model request", () => {
    expect(shouldUseAllModels(false)).toBe(false);
  });
  it("keeps forced single-model actions out of collaboration", () => {
    expect(shouldUseAllModels(true, true)).toBe(false);
  });
  it("answers voice calls with one fast model even when All Model is on", () => {
    expect(shouldUseAllModels(true, false, { voice: true, automatic: false })).toBe(false);
  });
  it("lets the automatic default step aside for quick questions only", () => {
    expect(shouldUseAllModels(true, false, { automatic: true, quickQuestion: true })).toBe(false);
    expect(shouldUseAllModels(true, false, { automatic: true, quickQuestion: false })).toBe(true);
  });
  it("keeps collaboration when the student switched All Model on themselves", () => {
    expect(shouldUseAllModels(true, false, { automatic: false, quickQuestion: true })).toBe(true);
  });
  it("calls only short, plain questions without attachments quick", () => {
    expect(isQuickChatQuestion("বাংলাদেশের রাজধানী কী?")).toBe(true);
    expect(isQuickChatQuestion("বাংলাদেশের রাজধানী কী?", true)).toBe(false);
    expect(isQuickChatQuestion("এই অঙ্কটি ধাপে ধাপে সমাধান করো")).toBe(false);
    expect(isQuickChatQuestion("ক".repeat(161))).toBe(false);
  });
});
