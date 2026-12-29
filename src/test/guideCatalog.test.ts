import { describe, expect, it } from "vitest";
import { GUIDE_COMPANIES, getGuideCompany, guideChatPath, isGuideClass } from "@/lib/guideCatalog";

describe("Class 1–9 guide selection", () => {
  it("uses guides for Class 1–9 and keeps Test Paper for Class 10", () => {
    for (const studentClass of [1, 5, 9]) expect(isGuideClass(studentClass)).toBe(true);
    expect(isGuideClass(10)).toBe(false);
    expect(isGuideClass(null)).toBe(false);
    expect(isGuideClass(11)).toBe(false);
  });

  it("offers the named guide companies with stable unique ids", () => {
    expect(GUIDE_COMPANIES.map((company) => company.name)).toEqual(["Made Easy", "Panjeree", "Lecture", "Anupam"]);
    expect(new Set(GUIDE_COMPANIES.map((company) => company.id)).size).toBe(GUIDE_COMPANIES.length);
    expect(GUIDE_COMPANIES.every((company) => company.logo.endsWith(".svg"))).toBe(true);
    expect(new Set(GUIDE_COMPANIES.map((company) => company.logo)).size).toBe(4);
    expect(getGuideCompany("panjeree")?.name).toBe("Panjeree");
    expect(getGuideCompany("unknown")).toBeNull();
  });

  it("carries the selected company and subject into independent AI study help", () => {
    const path = guideChatPath("Panjeree", "প্রাথমিক গণিত");
    expect(path).toContain("mode=basic");
    expect(path).toContain("guide=Panjeree");
    expect(path).toContain(`subject=${encodeURIComponent("প্রাথমিক গণিত")}`);
  });
});
