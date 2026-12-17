import { describe, expect, it } from "vitest";
import { classScopedLabSimulations, clampFractionNumerator, labSubjectPath, mergeLabChapters } from "@/lib/educationLabRules";

describe("class-wise 3D Learning Lab rules", () => {
  it("keeps selected fractions between zero and the total equal parts", () => {
    expect(clampFractionNumerator(4, 2)).toBe(2);
    expect(clampFractionNumerator(1, 4)).toBe(1);
    expect(clampFractionNumerator(-1, 4)).toBe(0);
  });
  it("keeps basic subjects at chapter-only and group science subjects at chapter plus topic", () => {
    for (const title of ["বাংলা সাহিত্য", "English For Today", "গণিত", "ICT"]) expect(labSubjectPath(title)).toBe("chapter-only");
    for (const title of ["পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান", "উচ্চতর গণিত", "বিজ্ঞান"]) expect(labSubjectPath(title)).toBe("chapter-and-topic");
  });

  it("offers simpler models earlier and advanced science models from Class 6", () => {
    expect(classScopedLabSimulations("গণিত", 1).map((model) => model.id)).toEqual(["counting", "geometry"]);
    expect(classScopedLabSimulations("গণিত", 3).map((model) => model.id)).toEqual(["counting", "fractions", "geometry"]);
    expect(classScopedLabSimulations("গণিত", 6).map((model) => model.id)).toEqual(["fractions", "geometry"]);
    expect(classScopedLabSimulations("গণিত", null)).toEqual([]);
    expect(classScopedLabSimulations("পদার্থবিজ্ঞান", 5)).toEqual([]);
    expect(classScopedLabSimulations("পদার্থবিজ্ঞান", 6).map((model) => model.id)).toEqual(["orbit", "force"]);
    expect(classScopedLabSimulations("সংগীত", 10)).toEqual([]);
  });

  it("preserves source chapters and adds only clearly separate model chapters", () => {
    expect(mergeLabChapters(["কোষ ও টিস্যু"], ["কোষ ও টিস্যু", "3D concept demo"])).toEqual(["কোষ ও টিস্যু", "3D concept demo"]);
  });
});