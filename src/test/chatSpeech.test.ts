import { beforeEach, describe, expect, it } from "vitest";
import { loadChatSpeechGender, saveChatSpeechGender, splitChatSpeechSegments } from "@/lib/chatSpeech";

describe("bilingual chat speech", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("splits Bengali and English into language-matched segments without translating", () => {
    expect(splitChatSpeechSegments("হ্যালো, welcome to SSC Master AI!")).toEqual([
      { text: "হ্যালো,", language: "bn-BD" },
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

  it("stores the speaker gender independently for each chat", () => {
    expect(loadChatSpeechGender("chat-a")).toBeNull();
    expect(loadChatSpeechGender("chat-b")).toBeNull();
    saveChatSpeechGender("male", "chat-a");
    expect(loadChatSpeechGender("chat-a")).toBe("male");
    expect(loadChatSpeechGender("chat-b")).toBeNull();
    saveChatSpeechGender("female", "chat-b");
    expect(loadChatSpeechGender("chat-a")).toBe("male");
    expect(loadChatSpeechGender("chat-b")).toBe("female");
  });

  it("does not carry a previous chat's selection into a new chat", () => {
    saveChatSpeechGender("female", "old-chat");
    expect(loadChatSpeechGender("new-chat")).toBeNull();
  });
});
