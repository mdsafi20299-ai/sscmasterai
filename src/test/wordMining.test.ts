import { describe, expect, it } from "vitest";
import { BASIC_WORDS, PRO_WORDS } from "@/data/wordMiningWords";
import { WORD_MINING_VERBS } from "@/data/wordMiningVerbs";
import { ENGLISH_TENSES, GRAMMAR_LEVELS, GRAMMAR_TOPICS, isMeaningAnswerCorrect } from "@/lib/wordMining";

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

  it("uses the supplied V0–V5 labels and exact Go forms", () => {
    expect(GRAMMAR_LEVELS).toEqual(["V0", "V1", "V2", "V3", "V4", "V5"]);
    const go = WORD_MINING_VERBS.find((verb) => verb.id === "verb-go");
    expect(go?.forms).toEqual(["go", "go", "went", "gone", "goes", "going"]);
    expect(go?.meaning).toBe("যাওয়া");
    expect(WORD_MINING_VERBS.find((verb) => verb.id === "verb-zip")?.forms).toEqual(["zip", "zip", "zipped", "zipped", "zips", "zipping"]);
  });

  it("provides a substantial searchable verb library with unique IDs and complete forms", () => {
    expect(WORD_MINING_VERBS.length).toBeGreaterThanOrEqual(200);
    expect(new Set(WORD_MINING_VERBS.map((verb) => verb.id)).size).toBe(WORD_MINING_VERBS.length);
    expect(WORD_MINING_VERBS.every((verb) => verb.forms.length === 6 && verb.forms.every(Boolean) && verb.meaning.length > 0 && verb.pronunciation.length > 0)).toBe(true);
  });

  it("includes the requested SSC grammar topics", () => {
    expect(GRAMMAR_TOPICS).toEqual(expect.arrayContaining([
      "Parts of Speech", "Tense", "Article", "Preposition", "Conjunction", "Pronoun", "Adjective", "Adverb",
      "Voice Change", "Narration", "Right Form of Verbs", "Subject-Verb Agreement", "Sentence Structure",
      "Conditional Sentences", "Tag Questions", "Degree", "Modals", "Punctuation", "Completing Sentences",
      "Clauses and Phrases", "Transformation of Sentences", "Sentence Correction", "Appropriate Connectors",
      "Synonyms and Antonyms", "Phrasal Verbs",
    ]));
  });

  it("includes all twelve tense lessons with explicit structures", () => {
    expect(ENGLISH_TENSES).toHaveLength(12);
    expect(ENGLISH_TENSES.every((tense) => tense.name && tense.bengali && tense.structure)).toBe(true);
  });

  it("accepts an exact Bengali meaning after trimming and punctuation normalization", () => {
    expect(isMeaningAnswerCorrect("  আপেল। ", "আপেল")).toBe(true);
    expect(isMeaningAnswerCorrect("কমলা", "আপেল")).toBe(false);
  });
});