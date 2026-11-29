import { describe, expect, it } from "vitest";
import {
  adminAiHistoryStorageKey,
  readAdminAiHistory,
  writeAdminAiHistory,
  type AdminAiMessage,
} from "@/lib/adminAiHistory";

const createStorage = () => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
};

describe("Admin AI account-scoped history", () => {
  it("keeps one Admin's messages unavailable to another account", () => {
    const storage = createStorage();
    const messages: AdminAiMessage[] = [{ role: "user", content: "Private admin note", ts: 100 }];

    writeAdminAiHistory("admin-a", messages, storage);

    expect(storage.values.has("ssc_admin_ai_history")).toBe(false);
    expect(storage.values.get(adminAiHistoryStorageKey("admin-a"))).toBe(JSON.stringify(messages));
    expect(readAdminAiHistory("admin-a", storage)).toEqual(messages);
    expect(readAdminAiHistory("admin-b", storage)).toEqual([]);
  });

  it("ignores malformed JSON and entries without a valid message shape", () => {
    const storage = createStorage();
    storage.values.set(adminAiHistoryStorageKey("admin-a"), "not-json");
    expect(readAdminAiHistory("admin-a", storage)).toEqual([]);

    storage.values.set(adminAiHistoryStorageKey("admin-a"), JSON.stringify([
      { role: "assistant", content: "Valid", ts: 200 },
      { role: "system", content: "Not a chat message", ts: 201 },
      { role: "user", content: "Bad timestamp", ts: "202" },
    ]));
    expect(readAdminAiHistory("admin-a", storage)).toEqual([{ role: "assistant", content: "Valid", ts: 200 }]);
  });

  it("does not load history without an authenticated account ID", () => {
    const storage = createStorage();
    storage.values.set("ssc_admin_ai_history", JSON.stringify([{ role: "user", content: "Legacy", ts: 1 }]));
    expect(readAdminAiHistory("", storage)).toEqual([]);
  });
});