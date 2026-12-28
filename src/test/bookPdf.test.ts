import { describe, expect, it } from "vitest";
import { bookOutlineRows, bookPdfFileName, paginateOutline, parseNoteBlocks, type OutlineSection } from "@/lib/bookPdf";
import { buildChapterNotePrompt, cleanChapterNote, CHAPTER_NOTE_MAX_CHARS } from "../../supabase/functions/_shared/chapter-note";

const section = (id: string, title: string, order: number, page: number | null, parent: string | null = null): OutlineSection =>
  ({ id, parent_id: parent, title, section_type: parent ? "topic" : "chapter", sort_order: order, page_start: page });

describe("SSC Master AI book PDF outline", () => {
  it("lists verified chapters in book order with their own topics and printed pages", () => {
    const rows = bookOutlineRows([
      section("c2", "অনুপাত ও শতকরা", 20, 38),
      section("t1", "অঙ্কপাতন", 11, 1, "c1"),
      section("c1", "স্বাভাবিক সংখ্যা ও ভগ্নাংশ", 10, 1),
    ]);
    expect(rows).toEqual([
      { kind: "chapter", number: "1", title: "স্বাভাবিক সংখ্যা ও ভগ্নাংশ", page: 1 },
      { kind: "topic", number: "1.1", title: "অঙ্কপাতন", page: 1 },
      { kind: "chapter", number: "2", title: "অনুপাত ও শতকরা", page: 38 },
    ]);
  });
  it("adds nothing that is not a saved section", () => {
    expect(bookOutlineRows([])).toEqual([]);
    expect(paginateOutline([])).toEqual([]);
  });
  it("keeps every row once across pages and never strands a chapter above its first topic", () => {
    const sections: OutlineSection[] = [];
    for (let c = 1; c <= 6; c += 1) {
      sections.push(section(`c${c}`, `অধ্যায় ${c}`, c * 100, c));
      for (let t = 1; t <= 4; t += 1) sections.push(section(`c${c}t${t}`, `টপিক ${t}`, c * 100 + t, c, `c${c}`));
    }
    const rows = bookOutlineRows(sections);
    const pages = paginateOutline(rows, 5);
    expect(pages.flat()).toEqual(rows);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(page[page.length - 1].kind === "chapter" && rows[rows.indexOf(page[page.length - 1]) + 1]?.kind === "topic").toBe(false);
  });
  it("names the file after the class and book", () => {
    expect(bookPdfFileName("গণিত", 6)).toBe("SSC-Master-AI-Class-6-গণিত.pdf");
    expect(bookPdfFileName("  / ", null)).toBe("SSC-Master-AI-Class-x-book.pdf");
  });
  it("draws an AI note as headings, points and text without adding anything", () => {
    expect(parseNoteBlocks("## সহজ কথায়\nভগ্নাংশ হলো অংশ।\n\n## মূল ধারণা\n- লব\n• হর\n## ")).toEqual([
      { kind: "heading", text: "সহজ কথায়" }, { kind: "text", text: "ভগ্নাংশ হলো অংশ।" },
      { kind: "heading", text: "মূল ধারণা" }, { kind: "bullet", text: "লব" }, { kind: "bullet", text: "হর" },
    ]);
  });
});

describe("AI chapter notes", () => {
  const good = "## সহজ কথায়\n" + "ভগ্নাংশ হলো পূর্ণ জিনিসের সমান অংশ। ".repeat(4).trim() + "\n## মূল ধারণা\n- লব ওপরে থাকে\n- হর নিচে থাকে\n## উদাহরণ\nএকটি রুটির ৩/৪ অংশ।\n## নিজে করো\n- ১/২ আঁকো";
  it("tells the AI not to copy the textbook or claim pages, boards or years", () => {
    const prompt = buildChapterNotePrompt({ bookTitle: "গণিত", chapterTitle: "অনুপাত ও শতকরা", topics: ["অনুপাত"], sourceMaterial: "অনুপাতের সংজ্ঞা ও উদাহরণ", studentClass: 6, educationType: "school" });
    expect(prompt.system).toContain("হুবহু লিখো না");
    expect(prompt.system).toContain("## অধ্যায়ের সারাংশ");
    expect(prompt.system).toContain("## পরীক্ষায় মনে রাখবে");
    expect(prompt.system).toContain("২২০ শব্দের মধ্যে");
    expect(prompt.system).toContain("Class 6");
    expect(prompt.user).toContain("অনুপাত ও শতকরা");
    expect(prompt.user).toContain("অনুপাতের সংজ্ঞা ও উদাহরণ");
  });
  it("keeps a well-formed note and strips Markdown marks the PDF cannot draw", () => {
    expect(cleanChapterNote("```\n" + good.replace("লব ওপরে", "**লব** ওপরে") + "\n```")).toBe(good);
  });
  it("rejects an empty, too short or shapeless reply instead of saving it", () => {
    expect(cleanChapterNote("")).toBeNull();
    expect(cleanChapterNote("দুঃখিত, পারছি না।")).toBeNull();
    expect(cleanChapterNote("ক".repeat(400))).toBeNull();
  });
  it("cuts an over-long note at a full line so it fits one page", () => {
    const long = good + "\n" + Array.from({ length: 80 }, (_, i) => `- অতিরিক্ত পয়েন্ট নম্বর ${i}`).join("\n");
    const cut = cleanChapterNote(long)!;
    expect(cut.length).toBeLessThanOrEqual(CHAPTER_NOTE_MAX_CHARS);
    expect(long.startsWith(cut)).toBe(true);
    expect(long[cut.length]).toBe("\n");
  });
});
