import { describe, expect, it } from "vitest";
import { buildRepracticeSet, withSerials, type ExamAttempt } from "@/lib/examAttempts";

const q = (question: string, userIndex: number, correctIndex = 0) => ({ question, options: ["a", "b"], correctIndex, userIndex, explanation: "" });
const attempt = (id: string, takenAt: number, subject: string, questions: ReturnType<typeof q>[]): ExamAttempt => ({
  id, subject, total: questions.length, correct: 0, wrong: 0, skipped: 0, percent: 0, durationSec: 0, takenAt, questions,
});

describe("saved exam re-practice", () => {
  it("puts wrong or skipped questions first", () => {
    const set = buildRepracticeSet([attempt("1", 1, "Math", [q("right", 0), q("wrong", 1), q("skipped", -1)])]);
    expect(set.map((item) => item.question)).toEqual(["wrong", "skipped", "right"]);
  });

  it("keeps each question once, using the latest attempt", () => {
    const set = buildRepracticeSet([
      attempt("old", 1, "Math", [q("Same  Q", 1)]),
      attempt("new", 2, "Math", [q("same q", 0)]),
    ]);
    expect(set).toHaveLength(1);
  });

  it("filters by subject and respects the limit", () => {
    const set = buildRepracticeSet([attempt("1", 1, "Math", [q("m1", 1), q("m2", 1)]), attempt("2", 2, "Bangla", [q("b1", 1)])], 1, "Math");
    expect(set.map((item) => item.question)).toEqual(["m1"]);
  });
});

describe("exam serial numbers", () => {
  it("numbers the oldest exam 1 and lists newest first", () => {
    const list = withSerials([{ takenAt: 10 }, { takenAt: 30 }, { takenAt: 20 }]);
    expect(list.map((item) => [item.takenAt, item.serial])).toEqual([[30, 3], [20, 2], [10, 1]]);
  });
});
