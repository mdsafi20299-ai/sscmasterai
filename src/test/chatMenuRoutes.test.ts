import { describe, expect, it } from "vitest";
import {
  CHAT_COMMAND_DESTINATIONS,
  CHAT_COMMAND_GROUPS,
  CHAT_COMMAND_SHORTCUTS,
  getChatCommandCategoryPath,
  getChatCommandDestinationPath,
  shouldShowChatCatalogItem,
} from "@/components/ChatCommandMenu";

describe("AI Chat command destination registry", () => {
  it("discovers every category, nested option, and footer shortcut", () => {
    expect(CHAT_COMMAND_GROUPS).toHaveLength(35);
    expect(CHAT_COMMAND_GROUPS.reduce((count, group) => count + group.items.length, 0)).toBe(296);
    expect(CHAT_COMMAND_SHORTCUTS).toHaveLength(4);
    expect(CHAT_COMMAND_DESTINATIONS).toHaveLength(300);
  });

  it("assigns a unique route to every menu entry and category", () => {
    const entryRoutes = CHAT_COMMAND_DESTINATIONS.map((entry) => getChatCommandDestinationPath(entry, "session-check"));
    const categoryRoutes = CHAT_COMMAND_GROUPS.map((_, index) => getChatCommandCategoryPath(index, "session-check"));
    const allRoutes = [...entryRoutes, ...categoryRoutes];

    expect(entryRoutes).toHaveLength(300);
    expect(categoryRoutes).toHaveLength(35);
    expect(new Set(allRoutes).size).toBe(335);
    expect(entryRoutes.every((route) => route.includes("menuEntry="))).toBe(true);
  });

  it("keeps active composer controls available without repeating them in the catalog", () => {
    const items = CHAT_COMMAND_GROUPS.flatMap((group) => group.items);
    for (const label of ["Search Web", "Web Search", "Code", "Voice Input", "Upload File", "Camera", "Light Mode", "Auto Theme"]) {
      const item = items.find((candidate) => candidate.label === label);
      expect(item ? shouldShowChatCatalogItem(item) : null).toBe(false);
    }
    const deepThinking = items.find((item) => item.label === "Deep Thinking");
    expect(deepThinking ? shouldShowChatCatalogItem(deepThinking) : null).toBe(true);
  });

  it("routes existing destinations to their real page and new tools to dedicated command paths", () => {
    const existing = CHAT_COMMAND_DESTINATIONS.find((entry) => entry.item.label === "Generate Image");
    const prompt = CHAT_COMMAND_DESTINATIONS.find((entry) => entry.item.label === "Explain Topic");

    expect(existing && getChatCommandDestinationPath(existing)).toMatch(/^\/image-create\?/);
    expect(prompt && getChatCommandDestinationPath(prompt)).toMatch(/^\/chat\/commands\/item\//);
  });

  it("routes temporary, incognito, and memory controls to their dedicated screens", () => {
    const temporary = CHAT_COMMAND_DESTINATIONS.find((entry) => entry.groupLabel === "New Chat" && entry.item.label === "Temporary Chat");
    const incognito = CHAT_COMMAND_DESTINATIONS.find((entry) => entry.groupLabel === "New Chat" && entry.item.label === "New Incognito Chat");
    const memory = CHAT_COMMAND_DESTINATIONS.find((entry) => entry.groupLabel === "Memory" && entry.item.label === "Memory Settings");
    expect(temporary?.route).toBe("/chat/temporary");
    expect(incognito?.route).toBe("/chat/incognito");
    expect(memory?.route).toBe("/chat/memory");
  });
});