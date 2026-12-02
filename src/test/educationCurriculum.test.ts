import { describe, expect, it } from "vitest";
import { EDUCATION_CURRICULUM, EDUCATION_GROUPS, findCurriculumTopic } from "@/data/educationCurriculum";

describe("Education Lab curriculum", () => {
  it("covers each requested school subject group with chapter and topic data", () => {
    expect(EDUCATION_GROUPS).toEqual(expect.arrayContaining([
      "বাংলা", "English", "Mathematics", "Science", "বাংলাদেশ ও বিশ্বপরিচয়", "ইসলাম ও নৈতিক শিক্ষা", "অন্যান্য বিষয়",
    ]));
    expect(EDUCATION_CURRICULUM.length).toBeGreaterThan(50);
    expect(EDUCATION_CURRICULUM.every((item) => item.id && item.subject && item.chapter && item.topic)).toBe(true);
    expect(new Set(EDUCATION_CURRICULUM.map((item) => item.id)).size).toBe(EDUCATION_CURRICULUM.length);
  });

  it("maps only existing interactive models and keeps the supplied Go example discoverable", () => {
    expect(findCurriculumTopic("science-chemistry-matter-and-structure-structure-of-an-atom")?.simulationId).toBe("atom");
    expect(findCurriculumTopic("science-general-science-earth-and-environment-solar-system")?.simulationId).toBe("orbit");
    expect(findCurriculumTopic("english-english-1st-paper-story-and-poem-original-english-story-with-bengali-meaning")?.kind).toBe("story");
  });
});