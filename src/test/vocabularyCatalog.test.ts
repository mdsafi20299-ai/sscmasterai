import { describe, expect, it } from "vitest";
import useful from "../../public/vocabulary/useful.json";
import advanced from "../../public/vocabulary/advanced.json";
import { filterVocabulary } from "@/lib/vocabularyCatalog";
import { vocabularySpeechParts } from "@/lib/vocabularySpeech";

describe("verified-source vocabulary collections", () => {
  it("contains exactly 2000 Useful entries", () => { expect(useful).toHaveLength(2000); });
  it("contains exactly 5000 separate Advanced entries", () => { expect(advanced).toHaveLength(5000); });
  it("has no case-insensitive duplicates or empty Bengali meanings", () => {
    const all=[...useful,...advanced];
    expect(new Set(all.map((r) => r.word.toLowerCase())).size).toBe(7000);
    expect(all.filter((r) => !/[\u0980-\u09ff]/u.test(r.meaning))).toEqual([]);
  });
  it("orders each collection by measured commonness, with Useful before Advanced", () => {
    for (const rows of [useful,advanced]) expect(rows.every((r,i) => i === 0 || rows[i-1].frequency >= r.frequency)).toBe(true);
    expect(useful[1999].frequency).toBeGreaterThanOrEqual(advanced[0].frequency);
  });
  it("finds I equals আমি in both English and Bengali search", () => {
    expect(useful.find((r) => r.word === "I")?.meaning).toBe("আমি");
    expect(filterVocabulary(useful,"আমি","I","all").map((r) => r.word)).toContain("I");
    expect(filterVocabulary(useful,"apple","B","all")).toEqual([]);
  });
  it("speaks English before Bengali using the right locales", () => {
    expect(vocabularySpeechParts("I","আমি")).toEqual([{text:"I",lang:"en-US"},{text:"আমি",lang:"bn-BD"}]);
  });
});
