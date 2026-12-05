import { it, expect } from "vitest";
import { buildStudentLearningContext } from "../../supabase/functions/_shared/student-learning";
it.each([6, 7, 8, 9, 10])("uses the saved Class %i for learning", (value) => {
  expect(buildStudentLearningContext(value)).toContain(`Class ${value} level`);
  expect(buildStudentLearningContext(value)).toContain("only attribute textbook examples to verified source excerpts");
});
it("does not default missing or invalid classes to SSC", () => {
  for (const value of [null, undefined, 5, 11, "10"]) expect(buildStudentLearningContext(value)).toContain("Do not assume Class 10");
});