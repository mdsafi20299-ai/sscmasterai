import { describe, expect, it } from "vitest";
import { resolveChatPrivacyMode, shouldPersistChatSession } from "@/lib/chatPrivacy";

describe("chat privacy modes", () => {
  it("keeps Temporary and Incognito chats out of persistent history", () => {
    expect(shouldPersistChatSession(resolveChatPrivacyMode("temporary"), true)).toBe(false);
    expect(shouldPersistChatSession(resolveChatPrivacyMode("incognito"), true)).toBe(false);
  });

  it("respects the account history switch for normal chats", () => {
    expect(shouldPersistChatSession("normal", false)).toBe(false);
    expect(shouldPersistChatSession("normal", true)).toBe(true);
  });
});