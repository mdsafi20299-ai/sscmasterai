import { describe, expect, it } from "vitest";
import { getQuestionTypeFromParam, isQuestionBankYear, isVerifiedOfficialQuestionSource } from "@/lib/questionBankRules";

describe("historical question safeguards", () => {
  it("marks an item as official only when its published metadata explicitly verifies a recognized source", () => {
    expect(isVerifiedOfficialQuestionSource({ source: "board", verifiedOfficial: true })).toBe(true);
    expect(isVerifiedOfficialQuestionSource({ source: "board", year: "2020" })).toBe(false);
    expect(isVerifiedOfficialQuestionSource({ source: "unknown", verifiedOfficial: true })).toBe(false);
  });

  it("limits the selectable historical question years to 2015 through 2025 inclusive", () => {
    expect(isQuestionBankYear("2015")).toBe(true);
    expect(isQuestionBankYear("2025")).toBe(true);
    expect(isQuestionBankYear("2014")).toBe(false);
    expect(isQuestionBankYear("2026")).toBe(false);
  });

  it("opens the requested MCQ or CQ filter from a category link and ignores unknown filters", () => {
    expect(getQuestionTypeFromParam("mcq")).toBe("mcq");
    expect(getQuestionTypeFromParam("cq")).toBe("cq");
    expect(getQuestionTypeFromParam("unknown")).toBe("all");
  });
});