import { describe, expect, it } from "vitest";
import sources from "@/data/officialBookSources.json";
import { officialBookSource } from "@/lib/officialBookSources";

describe("official 2026 book reference links", () => {
  it("keeps every source under NCTB and downloads under the official linked hosts", () => {
    expect(Object.keys(sources)).toHaveLength(238);
    for (const source of Object.values(sources)) {
      expect(new URL(source.sourceUrl).hostname).toBe("nctb.gov.bd");
      expect(new URL(source.readUrl).hostname).toBe("drive.google.com");
      if (source.backupUrl) expect(new URL(source.backupUrl).hostname).toBe("drive.egovcloud.gov.bd");
    }
  });
  it("does not attach a reference to another title or edition", () => {
    const id = "nctb-2026-school-1-3";
    const source = sources[id];
    const book = { id, title: source.title, edition: 2026, source_url: source.sourceUrl };
    expect(officialBookSource(book)?.readUrl).toBe(source.readUrl);
    expect(officialBookSource({ ...book, read_url: "https://nctb.gov.bd/updated.pdf" })?.readUrl).toBe("https://nctb.gov.bd/updated.pdf");
    expect(officialBookSource({ ...book, edition: 2025 })).toBeNull();
    expect(officialBookSource({ ...book, title: "অন্য বই" })).toBeNull();
    expect(officialBookSource({ ...book, source_url: "https://example.com/" })).toBeNull();
  });
});