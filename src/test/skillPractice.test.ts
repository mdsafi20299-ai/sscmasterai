import { describe, expect, it } from "vitest";
import { parsePracticeAiResult } from "@/lib/skillPractice";

describe("Skill Practice AI feedback", () => {
  it("bounds a parsed feedback score and preserves teacher feedback", () => {
    const result = parsePracticeAiResult('{"score":120,"feedback":"ভালো চেষ্টা","strengths":["ধাপ দেখিয়েছ"],"improvements":["উদাহরণ দাও"],"next_task":"আরেকটি task"}');
    expect(result.score).toBe(100);
    expect(result.feedback).toBe("ভালো চেষ্টা");
    expect(result.strengths).toEqual(["ধাপ দেখিয়েছ"]);
    expect(result.nextTask).toBe("আরেকটি task");
  });

  it("does not invent a numeric score for a non-JSON answer", () => {
    const result = parsePracticeAiResult("এখানে একটি সাধারণ feedback আছে");
    expect(result.score).toBeNull();
    expect(result.feedback).toBe("এখানে একটি সাধারণ feedback আছে");
  });
});