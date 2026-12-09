import { describe, expect, it } from "vitest";
import {
  areQuestionDuplicates,
  createQuestionFingerprint,
  filterFreshQuestions,
  normalizeQuestionText,
  parseGeneratedQuestions,
} from "@/lib/questionGeneration";

describe("AI question generation safety and history", () => {
  it("normalizes punctuation and case before comparison", () => {
    expect(normalizeQuestionText("What causes Acid Rain?  ")).toBe("what causes acid rain");
    expect(areQuestionDuplicates("What causes acid rain?", "what causes acid rain" )).toBe(true);
  });

  it("filters near duplicates from history and within the same generated set", () => {
    const fresh = filterFreshQuestions(
      [
        { question: "Why does acid rain damage old buildings?" },
        { question: "Why does acid rain damage historic buildings?" },
        { question: "What process forms acid rain?" },
      ],
      ["Why does acid rain damage buildings?"],
    );
    expect(fresh.map((item) => item.question)).toEqual(["What process forms acid rain?"]);
  });

  it("requires four valid options and an in-range answer for MCQs", () => {
    const valid = [{ question: "Which gas is released in photosynthesis?", options: ["Oxygen", "Nitrogen", "Helium", "Hydrogen"], correctIndex: 0, explanation: "Plants release oxygen." }];
    expect(parseGeneratedQuestions(JSON.stringify(valid), "mcq", 1)).toHaveLength(1);
    expect(() => parseGeneratedQuestions(JSON.stringify([{ ...valid[0], correctIndex: 4 }]), "mcq", 1)).toThrow("insufficient_valid_questions");
  });

  it("accepts descriptive answers only for their selected CQ or SQ type", () => {
    const rows = [{ question: "Explain the water cycle.", modelAnswer: "Water evaporates, condenses, and falls as precipitation.", explanation: "These are the main stages." }];
    expect(parseGeneratedQuestions(JSON.stringify(rows), "cq", 1)[0]).toMatchObject({ type: "cq", modelAnswer: rows[0].modelAnswer });
  });

  it("creates stable fingerprints that differ across subject and type", async () => {
    const base = { question: "What is photosynthesis?", subject: "Biology", chapter: "Plants", type: "mcq" as const };
    const fingerprint = await createQuestionFingerprint(base);
    expect(fingerprint).toBe(await createQuestionFingerprint({ ...base, question: "What is photosynthesis?!" }));
    expect(fingerprint).not.toBe(await createQuestionFingerprint({ ...base, subject: "Chemistry" }));
    expect(fingerprint).not.toBe(await createQuestionFingerprint({ ...base, type: "sq" }));
  });
});