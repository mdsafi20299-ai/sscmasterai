import { describe, expect, it } from "vitest";
import { emptySkillProgress, isSkillCoursePassed } from "@/lib/skillWorkspace";
import type { Json } from "@/integrations/supabase/types";

describe("verified Skill course completion", () => {
  it("starts learning time at zero", () => {
    expect(emptySkillProgress().learningSeconds).toBe(0);
  });

  it("counts a course only when every lesson is complete and its quiz is passed", () => {
    const lessons = ["lesson-1", "lesson-2", "lesson-3"];
    const scores = { "lesson-1": 1, "lesson-2": 1, "lesson-3": 1 } as Json;
    expect(isSkillCoursePassed(lessons, lessons, scores)).toBe(true);
  });

  it("does not pass a course with an incomplete lesson, failed quiz, or no lessons", () => {
    const lessons = ["lesson-1", "lesson-2"];
    const allPassed = { "lesson-1": 1, "lesson-2": 1 } as Json;
    const oneFailed = { "lesson-1": 1, "lesson-2": 0 } as Json;
    expect(isSkillCoursePassed(lessons, ["lesson-1"], allPassed)).toBe(false);
    expect(isSkillCoursePassed(lessons, lessons, oneFailed)).toBe(false);
    expect(isSkillCoursePassed([], [], {} as Json)).toBe(false);
  });
});