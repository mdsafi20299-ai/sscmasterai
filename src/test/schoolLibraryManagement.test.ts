import { describe, expect, it } from "vitest";
import { isHttpsSchoolSource, schoolBookDraftSchema, schoolSectionDraftSchema } from "@/lib/schoolLibraryManagement";
const book = { id: "math-2026", title: "গণিত", classes: [9,10], educationType: "school", edition: 2026, source: "https://nctb.gov.bd/", readUrl: "", published: false, verified: false };
const chapter = { title: "বাস্তব সংখ্যা", type: "chapter", source: "https://nctb.gov.bd/", parent: "", page: 1, order: 1, published: false, verified: false };
describe("school library publishing rules", () => {
  it("accepts a draft but never publishes an unverified book", () => {
    expect(schoolBookDraftSchema.safeParse(book).success).toBe(true);
    expect(schoolBookDraftSchema.safeParse({ ...book, published: true }).success).toBe(false);
    expect(schoolBookDraftSchema.safeParse({ ...book, published: true, verified: true }).success).toBe(true);
  });
  it("requires HTTPS sources and supported classes", () => {
    expect(isHttpsSchoolSource("")).toBe(false);
    expect(isHttpsSchoolSource("not a URL")).toBe(false);
    expect(isHttpsSchoolSource("https://user:password@nctb.gov.bd")).toBe(false);
    expect(schoolBookDraftSchema.safeParse({ ...book, source: "http://nctb.gov.bd/" }).success).toBe(false);
    expect(schoolBookDraftSchema.safeParse({ ...book, classes: [11] }).success).toBe(false);
    expect(schoolBookDraftSchema.safeParse({ ...book, classes: [] }).success).toBe(false);
    expect(schoolBookDraftSchema.safeParse({ ...book, readUrl: "javascript:alert(1)" }).success).toBe(false);
  });
  it("requires a verified printed PDF page for publication", () => {
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, page: null }).success).toBe(true);
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, published: true }).success).toBe(false);
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, published: true, verified: true, page: null }).success).toBe(false);
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, published: true, verified: true }).success).toBe(true);
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, page: 0 }).success).toBe(false);
  });
  it("requires a parent chapter for topics", () => {
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, type: "topic" }).success).toBe(false);
    expect(schoolSectionDraftSchema.safeParse({ ...chapter, type: "topic", parent: "chapter-id" }).success).toBe(true);
  });
});