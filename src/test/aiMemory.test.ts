import { describe, expect, it } from "vitest";
import { addAiMemoryEntry, containsSensitiveMemory, extractExplicitMemoryRequest, inferMemoryCategory, parseAiMemories, type AiMemoryEntry } from "@/lib/aiMemory";

describe("owner-approved AI memory safety", () => {
  it("accepts explicit preference memories and categorizes them", () => {
    const request = extractExplicitMemoryRequest("Remember this: I prefer Bengali answers");
    expect(request?.sensitive).toBe(false);
    expect(request?.content).toBe("I prefer Bengali answers");
    expect(inferMemoryCategory(request?.content ?? "")).toBe("preferences");
  });

  it("rejects passwords, API keys, email addresses, and phone numbers", () => {
    expect(containsSensitiveMemory("My password is sample-passphrase")).toBe(true);
    expect(containsSensitiveMemory("My API key is abc123")).toBe(true);
    expect(containsSensitiveMemory("Contact me at student@example.com")).toBe(true);
    expect(containsSensitiveMemory("Call me at +1 202 555 0184")).toBe(true);
    expect(extractExplicitMemoryRequest("Remember this: my password is sample-passphrase")?.sensitive).toBe(true);
  });

  it("removes sensitive entries and deduplicates safe entries", () => {
    const now = "2026-01-01T00:00:00.000Z";
    const unsafe = { id: "unsafe", category: "profile", content: "student@example.com" };
    expect(parseAiMemories([unsafe])).toEqual([]);
    const entry: AiMemoryEntry = { id: "one", category: "preferences", content: "Prefer Bengali answers", createdAt: now, updatedAt: now };
    const duplicate = { ...entry, id: "two", updatedAt: "2026-01-02T00:00:00.000Z" };
    const result = addAiMemoryEntry([entry], duplicate);
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("one");
    expect(result[0]?.updatedAt).toBe(duplicate.updatedAt);
  });
});