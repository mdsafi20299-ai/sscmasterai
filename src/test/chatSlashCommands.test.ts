import { describe, expect, it } from "vitest";
import { CHAT_SLASH_COMMANDS, matchChatSlashCommands, resolveChatSlashCommand } from "@/lib/chatSlashCommands";
import { CHAT_IMAGE_COMMANDS } from "@/lib/chatImageCommands";

describe("AI Chat slash commands", () => {
  it("offers 10 to 20 selectable commands when slash input is active", () => {
    expect(CHAT_SLASH_COMMANDS.length).toBeGreaterThanOrEqual(10);
    expect(CHAT_SLASH_COMMANDS.length).toBeLessThanOrEqual(20);
    expect(matchChatSlashCommands("/")).toHaveLength(CHAT_SLASH_COMMANDS.length + CHAT_IMAGE_COMMANDS.length);
  });

  it("turns a chosen command into a useful prompt while preserving the user's details", () => {
    expect(resolveChatSlashCommand("/math 2x + 4 = 10")).toContain("2x + 4 = 10");
    expect(resolveChatSlashCommand("regular message")).toBe("regular message");
  });
});