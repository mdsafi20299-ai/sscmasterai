import { beforeEach, describe, expect, it } from "vitest";
import {
  listChats,
  deleteChat,
  moveChatToDeleted,
  getChat,
  restoreChat,
  toggleArchived,
  toggleFavorite,
  togglePinned,
  toggleSaved,
  upsertChat,
} from "@/lib/chatHistory";

const seed = (id = "chat-a") => {
  upsertChat(id, [{ role: "user", content: "Question" }, { role: "assistant", content: "Answer" }]);
  return id;
};

describe("chat history menu operations", () => {
  beforeEach(() => localStorage.clear());

  it("persists saved, pinned, and favorite flags independently", () => {
    const id = seed();
    toggleSaved(id);
    togglePinned(id);
    toggleFavorite(id);

    expect(listChats()[0]).toMatchObject({ id, saved: true, pinned: true, favorite: true });
  });

  it("creates an automatic subject title from the opening question", () => {
    const id = "math-title";
    upsertChat(id, [{ role: "user", content: "Help me solve this math equation" }]);
    expect(getChat(id)?.title).toBe("SSC Mathematics Help");
  });

  it("moves archived chats out of the default list and keeps them available in the archive view", () => {
    const id = seed();
    toggleArchived(id);

    expect(listChats()).toHaveLength(0);
    expect(listChats({ includeArchived: true })).toMatchObject([{ id, archived: true }]);
    expect(getChat(id)).toMatchObject({ id, archived: true });
  });

  it("soft-deletes a chat and restores it without removing its messages", () => {
    const id = seed();
    moveChatToDeleted(id);

    expect(listChats()).toHaveLength(0);
    expect(listChats({ includeDeleted: true })[0]).toMatchObject({ id, messages: [{ content: "Question" }, { content: "Answer" }] });

    restoreChat(id);
    expect(listChats()[0]).toMatchObject({ id, messages: [{ content: "Question" }, { content: "Answer" }] });
  });

  it("keeps failed reply status in local history so error text is not treated as a completed answer", () => {
    const id = "failed-reply";
    upsertChat(id, [
      { role: "user", content: "প্রশ্ন" },
      { role: "assistant", content: "AI rate limit", outcomeStatus: "failed" },
    ]);
    expect(getChat(id)?.messages[1]?.outcomeStatus).toBe("failed");
  });

  it("permanently removes only the requested chat and preserves archived/deleted records", () => {
    const removable = seed("remove-me");
    const archived = seed("keep-archived");
    const deleted = seed("keep-deleted");
    toggleArchived(archived);
    moveChatToDeleted(deleted);

    deleteChat(removable);

    expect(listChats({ includeArchived: true, includeDeleted: true }).map((chat) => chat.id).sort()).toEqual([archived, deleted]);
  });
});