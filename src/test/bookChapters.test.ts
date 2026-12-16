import { describe, expect, it } from "vitest";
import { resolveBookChapters, simulationsForBook } from "@/lib/bookChapters";

describe("resolveBookChapters", () => {
  it("uses published chapters with their own topics first", () => {
    const result = resolveBookChapters("পদার্থবিজ্ঞান", 9, [
      { id: "c2", parent_id: null, title: "গতি", section_type: "chapter", sort_order: 2, lesson_text: null },
      { id: "c1", parent_id: null, title: "ভৌত রাশি", section_type: "chapter", sort_order: 1, lesson_text: "পাঠ" },
      { id: "t1", parent_id: "c1", title: "একক", section_type: "topic", sort_order: 1, lesson_text: null },
    ]);
    expect(result.source).toBe("published");
    expect(result.chapters.map((c) => c.title)).toEqual(["ভৌত রাশি", "গতি"]);
    expect(result.chapters[0].topics).toEqual(["একক"]);
  });
  it("falls back to the SSC syllabus only for Class 9–10", () => {
    expect(resolveBookChapters("পদার্থবিজ্ঞান", 9, []).source).toBe("syllabus");
    expect(resolveBookChapters("পদার্থবিজ্ঞান", 7, [])).toEqual({ chapters: [], source: "none" });
    expect(resolveBookChapters("সংগীত", 10, []).source).toBe("none");
  });
  it("never lends the School SSC syllabus to a Madrasa book", () => {
    expect(resolveBookChapters("পদার্থবিজ্ঞান", 9, [], "madrasa")).toEqual({ chapters: [], source: "none" });
    expect(resolveBookChapters("পদার্থবিজ্ঞান", 9, [], "school").source).toBe("syllabus");
  });
  it("maps 3D models to matching books only", () => {
    expect(simulationsForBook("রসায়ন").map((s) => s.id)).toEqual(["atom", "molecule"]);
    expect(simulationsForBook("সংগীত")).toEqual([]);
    // Stored with the single-codepoint য় (U+09DF), as the library table does.
    expect(simulationsForBook("রসা\u09dfন").map((s) => s.id)).toEqual(["atom", "molecule"]);
    expect(resolveBookChapters("রসা\u09dfন", 10, []).source).toBe("syllabus");
  });
});
