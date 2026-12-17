import { describe, expect, it } from "vitest";
import { EDUCATION_SIMULATIONS } from "@/data/educationSimulations";

describe("interactive Education Lab catalogue", () => {
  it("provides connected subject, chapter and topic data for implemented simulations", () => {
    expect(EDUCATION_SIMULATIONS.map((item) => item.id)).toEqual(["counting", "fractions", "orbit", "atom", "molecule", "geometry", "force", "cell", "plant-cell", "earth"]);
    expect(new Set(EDUCATION_SIMULATIONS.map((item) => item.subject))).toEqual(new Set(["Physics", "Chemistry", "Mathematics", "Biology", "Geography"]));
    expect(EDUCATION_SIMULATIONS.every((item) => item.chapter.length > 0 && item.topic.length > 0 && item.explanation.length > 0 && item.limitation.length > 0 && item.parts.length > 0)).toBe(true);
  });
});