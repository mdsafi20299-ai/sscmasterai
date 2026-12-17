import { describe, expect, it } from "vitest";
import { AI_DIRECTORY, DIRECTORY_CATEGORIES, directoryLetter, filterDirectory, parseRegistryPage, registryPageUrl, safeExternalLink } from "@/lib/aiDirectory";

describe("MCP & Plugins directory", () => {
  it("lists the assistants and builders the owner named", () => {
    const names = AI_DIRECTORY.map((entry) => entry.name);
    for (const name of ["ChatGPT", "Gemini", "Claude", "Lovable", "Bolt", "Replit"]) expect(names).toContain(name);
  });
  it("keeps every entry unique, linked and in a known category", () => {
    const categories = DIRECTORY_CATEGORIES.map((category) => category.id as string);
    expect(new Set(AI_DIRECTORY.map((entry) => entry.name.toLowerCase())).size).toBe(AI_DIRECTORY.length);
    for (const entry of AI_DIRECTORY) {
      expect(categories).toContain(entry.category);
      expect(entry.url).toMatch(/^https?:\/\/[^\s]+$/u);
      expect(entry.description.length).toBeGreaterThan(5);
    }
  });
  it("searches by name, filters by category and letter, and sorts A–Z", () => {
    expect(filterDirectory(AI_DIRECTORY, { query: "chatgpt" }).map((entry) => entry.name)).toEqual(["ChatGPT"]);
    expect(filterDirectory(AI_DIRECTORY, { category: "builder" }).every((entry) => entry.category === "builder")).toBe(true);
    const c = filterDirectory(AI_DIRECTORY, { letter: "C" }).map((entry) => entry.name);
    expect(c).toContain("Claude");
    expect(c.every((name) => directoryLetter(name) === "C")).toBe(true);
    expect(c).toEqual([...c].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
    expect(filterDirectory(AI_DIRECTORY, { query: "zzz-not-a-tool" })).toEqual([]);
  });
  it("opens only plain https links from the public registry", () => {
    expect(safeExternalLink("https://example.com/a")).toBe("https://example.com/a");
    expect(safeExternalLink("http://example.com")).toBeNull();
    expect(safeExternalLink("javascript:alert(1)")).toBeNull();
    expect(safeExternalLink("https://user:pass@example.com")).toBeNull();
    expect(safeExternalLink(undefined)).toBeNull();
  });
  it("reads a registry page, dropping malformed and duplicate rows", () => {
    const page = parseRegistryPage({
      servers: [
        { server: { name: "io.github.a/one", title: "One", description: "  First\nserver ", version: "1.0.0", websiteUrl: "javascript:x", repository: { url: "https://github.com/a/one" }, remotes: [{}] } },
        { server: { name: "io.github.a/one", title: "Duplicate" } },
        { server: { title: "No name" } },
        "bad",
      ],
      metadata: { nextCursor: "io.github.a/one:1.0.0" },
    });
    expect(page.servers).toEqual([{ id: "io.github.a/one", title: "One", description: "First server", version: "1.0.0", link: "https://github.com/a/one", remote: true }]);
    expect(page.nextCursor).toBe("io.github.a/one:1.0.0");
    expect(parseRegistryPage(null)).toEqual({ servers: [], nextCursor: null });
  });
  it("asks the registry for the latest versions with the search text and cursor", () => {
    const url = new URL(registryPageUrl(" github ", "abc"));
    expect(url.origin + url.pathname).toBe("https://registry.modelcontextprotocol.io/v0/servers");
    expect(url.searchParams.get("search")).toBe("github");
    expect(url.searchParams.get("version")).toBe("latest");
    expect(url.searchParams.get("cursor")).toBe("abc");
    expect(new URL(registryPageUrl("", null)).searchParams.has("search")).toBe(false);
  });
});
