import { describe, expect, it } from "vitest";
import evidence from "@/data/verifiedBookChapters.json";
import sources from "@/data/officialBookSources.json";

describe("reviewed textbook TOC evidence", () => {
  it("keeps book-specific official sources and complete ordered page references", () => {
    expect(evidence).toHaveLength(21);
    expect(evidence.reduce((sum, book) => sum + book.chapters.length, 0)).toBe(249);
    for (const book of evidence) {
      const source = (sources as Record<string, { readUrl: string; sourceUrl: string }>)[book.bookId];
      expect(book.readUrl).toBe(source.readUrl);
      expect(book.sourceUrl).toBe(source.sourceUrl);
      expect(book.pdfSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(new Set(book.chapters.map((chapter) => `${chapter.title}:${chapter.pageStart}`)).size).toBe(book.chapters.length);
      expect(book.chapters.map((chapter) => chapter.pageStart)).toEqual(book.chapters.map((chapter) => chapter.pageStart).sort((a, b) => a - b));
    }
  });
});
