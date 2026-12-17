import { describe, expect, it, vi } from "vitest";
import { importSectionDrafts, parseSectionImport } from "@/lib/schoolSectionImport";

const chapter = { title: "গণনা", type: "chapter", source_url: "https://nctb.gov.bd/" };
const topic = { ...chapter, title: "একক", type: "topic", parentTitle: "গণনা" };
describe("source-backed section draft imports", () => {
  it("validates the whole batch and puts parents before topics", () => {
    expect(parseSectionImport(JSON.stringify([topic, chapter]), []).map((row) => row.type)).toEqual(["chapter", "topic"]);
    expect(() => parseSectionImport(JSON.stringify([topic]), [])).toThrow("মূল অধ্যায়");
  });
  it("requires HTTPS sources, bounded input and no client publication fields", () => {
    for (const input of [[{ ...chapter, source_url: "http://example.com" }], [{ ...chapter, published: true }], Array(101).fill(chapter), []]) expect(() => parseSectionImport(JSON.stringify(input), [])).toThrow();
  });
  it("rejects duplicate rows before any save", () => {
    expect(() => parseSectionImport(JSON.stringify([chapter, chapter]), [])).toThrow("দুবার");
  });
  it("skips existing rows and links a topic to the same book's parent", async () => {
    const save = vi.fn().mockResolvedValue("topic-id");
    const result = await importSectionDrafts(parseSectionImport(JSON.stringify([chapter, topic]), []), [{ id: "chapter-id", title: chapter.title, section_type: "chapter", parent_id: null }], save);
    expect(result).toEqual({ saved: 1, skipped: 1, failed: null });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ type: "topic" }), "chapter-id", 2);
  });
  it("stops after failure and reports only confirmed saves", async () => {
    const save = vi.fn().mockResolvedValueOnce("chapter-id").mockRejectedValueOnce(new Error("denied"));
    const result = await importSectionDrafts(parseSectionImport(JSON.stringify([chapter, topic, { ...topic, title: "দশক" }]), []), [], save);
    expect(result).toEqual({ saved: 1, skipped: 0, failed: "একক" });
    expect(save).toHaveBeenCalledTimes(2);
  });
});