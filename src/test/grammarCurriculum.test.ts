import { describe, expect, it } from "vitest";
import { GRAMMAR_SECTIONS, getGrammarVerbForms, isGrammarPracticeCorrect } from "@/data/grammarCurriculum";
import { WORD_MINING_VERBS } from "@/data/wordMiningVerbs";

describe("requested grammar curriculum", () => {
  it("places With Clues before Basic, Substitution and Right Form", () => {
    expect(GRAMMAR_SECTIONS.map((s) => s.id)).toEqual(["clues", "basic", "substitution", "right-form", "additional"]);
  });
  it("uses the requested accurate Go forms and Bengali meanings", () => {
    const go = WORD_MINING_VERBS.find((v) => v.id === "verb-go");
    if (!go) throw new Error("Missing go");
    expect(getGrammarVerbForms(go).map((f) => f.word)).toEqual(["go", "goes", "went", "gone", "going"]);
    expect(getGrammarVerbForms(go).map((f) => f.meaning)).toEqual(["যাওয়া", "যায়", "গেল / গিয়েছিল", "গিয়েছে / যাওয়া হয়েছে", "যাচ্ছে / যাওয়া"]);
  });
  it("grades modal, gerund and first conditional practice against concrete keys", () => {
    const lessons = GRAMMAR_SECTIONS.flatMap((s) => s.lessons);
    expect(lessons.find((l) => l.id === "verb-modal")?.answer).toBe("obey");
    expect(lessons.find((l) => l.id === "verb-gerund")?.answer).toBe("answering");
    expect(lessons.find((l) => l.id === "verb-conditional")?.answer).toBe("will pass");
    expect(isGrammarPracticeCorrect("  WILL PASS ", "will pass")).toBe(true);
    expect(isGrammarPracticeCorrect("will passed", "will pass")).toBe(false);
  });
});
