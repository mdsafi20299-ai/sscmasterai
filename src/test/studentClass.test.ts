import { describe, it, expect } from "vitest";
import { parseStudentClass, parseStudentRoll, STUDENT_CLASSES } from "@/lib/studentClass";

describe("student registration rules", () => {
  it("accepts exactly Class 6 through 10", () => {
    expect(STUDENT_CLASSES).toEqual([6, 7, 8, 9, 10]);
    for (const value of STUDENT_CLASSES) expect(parseStudentClass(String(value))).toBe(value);
    for (const value of [null, "", 5, 11, 6.5, {}, true]) expect(parseStudentClass(value)).toBeNull();
  });
  it("accepts positive whole rolls, including Bangla digits", () => {
    expect(parseStudentRoll("২৫")).toBe(25);
    expect(parseStudentRoll("1")).toBe(1);
    for (const value of ["0", "-1", "1.5", "abc", "", "2147483648"]) expect(parseStudentRoll(value)).toBeNull();
  });
});