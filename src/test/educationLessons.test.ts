import { describe, expect, it } from "vitest";
import { EDUCATION_CURRICULUM, findCurriculumTopic } from "@/data/educationCurriculum";
import { buildEducationLessonPayload, buildEducationLessonPrompt, matchEducationLesson, parseEducationLesson } from "@/lib/educationLessons";

describe("Education Lab lessons", () => {
  it("asks for original story material and accurate, respectful religious lessons", () => {
    const story = findCurriculumTopic("english-english-1st-paper-story-and-poem-original-english-story-with-bengali-meaning");
    const religion = EDUCATION_CURRICULUM.find((item) => item.group === "ইসলাম ও নৈতিক শিক্ষা");
    expect(story).toBeDefined();
    expect(buildEducationLessonPrompt(story ?? { id: "", group: "English", subject: "", chapter: "", topic: "", kind: "story" })).toContain("কপিরাইটযুক্ত গল্প হুবহু উদ্ধৃত কোরো না");
    expect(religion).toBeDefined();
    expect(buildEducationLessonPrompt(religion ?? { id: "", group: "ইসলাম ও নৈতিক শিক্ষা", subject: "", chapter: "", topic: "", kind: "concept" })).toContain("যাচাইহীন উদ্ধৃতি");
  });

  it("parses and matches only Education Lab lessons", () => {
    const track = findCurriculumTopic("science-chemistry-matter-and-structure-structure-of-an-atom");
    expect(track).toBeDefined();
    const row = {
      id: "abc",
      title: "Structure of an atom",
      subject: "Chemistry",
      description: "Matter and Structure",
      created_at: "2026-01-01T00:00:00Z",
      payload: { kind: "lesson", domain: "education_lab", topicId: track?.id, group: "Science", chapter: "Matter and Structure", topic: "Structure of an atom", lessonText: "Atom lesson" },
    };
    const lesson = parseEducationLesson(row);
    expect(lesson?.lessonText).toBe("Atom lesson");
    expect(track && lesson ? matchEducationLesson(track, [lesson])?.id : null).toBe("abc");
    expect(parseEducationLesson({ ...row, payload: { kind: "lesson", domain: "other" } })).toBeNull();
  });

  it("creates a lesson payload with the expected domain and title", () => {
    expect(buildEducationLessonPayload({ group: "Science", subject: "Chemistry", chapter: "Matter", topic: "Atoms", title: "Atoms", lessonText: "Original lesson" }))
      .toMatchObject({ domain: "education_lab", kind: "lesson", title: "Atoms", lessonText: "Original lesson" });
    expect(buildEducationLessonPayload({ group: "Science", subject: "Chemistry", chapter: "Matter", topic: "Atoms", title: "Atoms", lessonText: "Original lesson", simulationId: "atom" }))
      .toMatchObject({ simulationId: "atom" });
  });
  it('accepts only a registered simulation for a published lesson', () => {
    const row = { id: 'lesson', title: 'Atom', subject: 'Chemistry', payload: { domain: 'education_lab', kind: 'lesson', simulationId: 'atom' } };
    expect(parseEducationLesson(row)?.simulationId).toBe('atom');
    expect(parseEducationLesson({ ...row, payload: { ...row.payload, simulationId: 'unverified-made-up-model' } })?.simulationId).toBeUndefined();
  });
});