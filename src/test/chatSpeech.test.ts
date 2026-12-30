import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadChatSpeechGender, saveChatSpeechGender, splitChatSpeechSegments } from "@/lib/chatSpeech";

describe("bilingual chat speech", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("splits Bengali and English into language-matched segments without translating", () => {
    expect(splitChatSpeechSegments("হ্যালো, welcome to SSC Master AI!")).toEqual([
      { text: "হ্যালো, ", language: "bn-BD" },
      { text: "welcome to SSC Master AI!", language: "en-US" },
    ]);
  });

  it("preserves English-only and Bengali-only answers", () => {
    expect(splitChatSpeechSegments("Hello students.")).toEqual([
      { text: "Hello students.", language: "en-US" },
    ]);
    expect(splitChatSpeechSegments("সবাই কেমন আছো?")).toEqual([
      { text: "সবাই কেমন আছো?", language: "bn-BD" },
    ]);
  });

  it("stores and restores the selected speaker gender", () => {
    expect(loadChatSpeechGender()).toBeNull();
    saveChatSpeechGender("male");
    expect(loadChatSpeechGender()).toBe("male");
    saveChatSpeechGender("female");
    expect(loadChatSpeechGender()).toBe("female");
  });
});
