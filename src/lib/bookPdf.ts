export type OutlineSection = { id: string; parent_id: string | null; title: string; section_type: string; sort_order: number; page_start: number | null };
export type OutlineRow = { kind: "chapter" | "topic"; number: string; title: string; page: number | null };

/** Rows that fit on one letterhead page: a chapter line counts 1, a topic line a little less. */
export const OUTLINE_PAGE_BUDGET = 15;
const weight = (row: OutlineRow) => row.kind === "chapter" ? 1 : 0.72;

/** Verified chapters in book order, each followed by its own topics. */
export function bookOutlineRows(sections: OutlineSection[]): OutlineRow[] {
  const ordered = [...sections].sort((a, b) => a.sort_order - b.sort_order);
  const rows: OutlineRow[] = [];
  ordered.filter((section) => section.section_type === "chapter").forEach((chapter, index) => {
    rows.push({ kind: "chapter", number: String(index + 1), title: chapter.title, page: chapter.page_start });
    ordered.filter((section) => section.parent_id === chapter.id).forEach((topic, topicIndex) => {
      rows.push({ kind: "topic", number: `${index + 1}.${topicIndex + 1}`, title: topic.title, page: topic.page_start });
    });
  });
  return rows;
}

/** Splits the outline into pages without ever leaving a chapter line alone at the bottom of a page. */
export function paginateOutline(rows: OutlineRow[], budget = OUTLINE_PAGE_BUDGET): OutlineRow[][] {
  const pages: OutlineRow[][] = [];
  let page: OutlineRow[] = [];
  let used = 0;
  rows.forEach((row, index) => {
    const next = rows[index + 1];
    const needed = weight(row) + (row.kind === "chapter" && next?.kind === "topic" ? weight(next) : 0);
    if (page.length > 0 && used + needed > budget) { pages.push(page); page = []; used = 0; }
    page.push(row);
    used += weight(row);
  });
  if (page.length > 0) pages.push(page);
  return pages;
}

/** A file name that is safe on phones and still names the book and class. */
export const bookPdfFileName = (title: string, studentClass: number | null | undefined) =>
  `SSC-Master-AI-Class-${studentClass ?? "x"}-${title.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/gu, "") || "book"}.pdf`;

export type NoteBlock = { kind: "heading" | "bullet" | "text"; text: string };

/** Turns an AI note ("## heading", "- point", plain lines) into blocks the PDF page draws; nothing is added. */
export function parseNoteBlocks(note: string): NoteBlock[] {
  return note.split("\n").map((line) => line.trim()).filter(Boolean).map((line): NoteBlock => {
    if (/^#{1,6}(\s|$)/u.test(line)) return { kind: "heading", text: line.replace(/^#{1,6}\s*/u, "") };
    if (/^[-•]\s+/u.test(line)) return { kind: "bullet", text: line.replace(/^[-•]\s+/u, "") };
    return { kind: "text", text: line };
  }).filter((block) => block.text);
}
