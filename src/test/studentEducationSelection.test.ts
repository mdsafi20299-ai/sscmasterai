import { describe, expect, it } from "vitest";
import { needsEducationTypeSelection } from "@/lib/studentClass";

describe("post-registration education system selection", () => {
  it("asks a registered Class 1–10 student only when their choice is empty", () => {
    expect(needsEducationTypeSelection({ student_class: 6, education_type: null })).toBe(6);
    expect(needsEducationTypeSelection({ student_class: "10", education_type: "" })).toBe(10);
  });

  it("does not ask users without a valid class or who already chose a system", () => {
    expect(needsEducationTypeSelection({ student_class: 11, education_type: null })).toBeNull();
    expect(needsEducationTypeSelection({ student_class: 6, education_type: "school" })).toBeNull();
    expect(needsEducationTypeSelection({ student_class: 6, education_type: "madrasa" })).toBeNull();
    expect(needsEducationTypeSelection(null)).toBeNull();
  });
});