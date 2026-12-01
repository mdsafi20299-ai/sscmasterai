import { describe, expect, it } from "vitest";
import { BASIC_WORDS, PRO_WORDS } from "@/data/wordMiningWords";
import { GRAMMAR_LEVELS, GRAMMAR_TOPICS, isMeaningAnswerCorrect } from "@/lib/wordMining";

describe("Word Mining learning data", () => {
  it("includes a complete bilingual example for the requested basic Apple entry", () => {
    const apple = BASIC_WORDS.find((word) => word.term === "apple");
    expect(apple).toMatchObject({ pronunciation: "অ্যাপল", meaning: "আপেল", example: "I eat an apple.", translation: "আমি একটি আপেল খাই।" });
  });

  it("keeps basic and pro vocabulary IDs unique within each collection", () => {
    for (const words of [BASIC_WORDS, PRO_WORDS]) {
      expect(new Set(words.map((word) => word.id)).size).toBe(words.length);
      expect(words.every((word) => word.term.length > 0 && word.meaning.length > 0 && word.example.length > 0 && word.translation.length > 0)).toBe(true);
    }
  });

  it("keeps the six owner-defined grammar level labels without guessing their meanings", () => {
    expect(GRAMMAR_LEVELS).toEqual(["V1", "V2", "V3", "V4", "V5", "V6"]);
  });

  it("includes the 14 SSC grammar topics requested without prewriting unverified lessons", () => {
    expect(GRAMMAR_TOPICS).toEqual([
      "Parts of Speech", "Tense", "Article", "Preposition", "Voice Change", "Narration",
      "Right Form of Verbs", "Transformation of Sentences", "Completing Sentences", "Sentence Correction",
      "Subject-Verb Agreement", "Conditional Sentences", "Punctuation", "Appropriate Connectors",
    ]);
  });

  it("accepts an exact Bengali meaning after trimming and punctuation normalization", () => {
    expect(isMeaningAnswerCorrect("  আপেল। ", "আপেল")).toBe(true);
    expect(isMeaningAnswerCorrect("কমলা", "আপেল")).toBe(false);
  });
});