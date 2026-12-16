import { it, expect } from "vitest";
import { buildStudentLearningContext, parseEducationType, shouldBlockBoardQuestions } from "../../supabase/functions/_shared/student-learning";
it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])("uses the saved Class %i for learning", (value) => {
  expect(buildStudentLearningContext(value, "school")).toContain(`Class ${value} level`);
  expect(buildStudentLearningContext(value, "school")).toContain("only attribute textbook examples to verified source excerpts");
});
it("does not default missing or invalid classes to SSC", () => {
  for (const value of [null, undefined, 0, 11, "10"]) expect(buildStudentLearningContext(value)).toContain("Do not assume Class 10");
});
it("teaches Class 1–5 as primary level without board questions", () => {
  const context = buildStudentLearningContext(3, "school");
  expect(context).toContain("primary-level child");
  expect(context).toContain("Classes 1 to 8 have no Board Questions");
});
it("keeps School and Madrasa curricula apart", () => {
  expect(buildStudentLearningContext(7, "madrasa")).toContain("Madrasa system (Dakhil level");
  expect(buildStudentLearningContext(4, "madrasa")).toContain("Ebtedayee");
  expect(buildStudentLearningContext(10, "madrasa")).toContain("Dakhil level where relevant");
  expect(buildStudentLearningContext(7, "school")).toContain("Never present Madrasa-only textbooks");
  expect(buildStudentLearningContext(10, "school")).toContain("Class 10/SSC level");
});
it("blocks Board-question requests until School or Madrasa is saved", () => {
  expect(shouldBlockBoardQuestions(10, "ঢাকা বোর্ডের প্রশ্ন দাও", "", null)).toBe(true);
  expect(shouldBlockBoardQuestions(10, "Board paper", "", "school")).toBe(false);
  expect(shouldBlockBoardQuestions(10, "Board paper", "", "madrasa")).toBe(false);
});
it("keeps accounts without an education choice outside both curricula", () => {
  expect(parseEducationType(null)).toBeNull();
  expect(parseEducationType("madrasa")).toBe("madrasa");
  expect(parseEducationType("college")).toBeNull();
  expect(buildStudentLearningContext(10)).toContain("have not chosen School or Madrasa");
  expect(buildStudentLearningContext(10)).not.toContain("School system");
});
