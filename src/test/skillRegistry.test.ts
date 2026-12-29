import { describe, expect, it } from "vitest";
import { FEATURE_GROUPS, PROMPT_SKILL_CATEGORIES, PROMPT_SKILL_PROGRAMS, SKILL_CATEGORIES } from "@/data/futureSkills";
import { SKILL_TOPIC_SECTIONS } from "@/data/skillTopics";
import { getSkillByName, getSkillResumeTarget, SKILL_PRIMARY_ACTIONS, SKILL_REGISTRY, skillPath } from "@/data/skillRegistry";
import { MASTER_SKILL_ENTRIES } from "@/data/masterSkills";
import { PROGRAMMING_STAGES } from "@/pages/ProgrammingMasterPage";

describe("all-Skills learning and creation registry", () => {
  it("includes all 24 core Skills named in the upload", () => {
    const requiredSkills = [
      "Artificial Intelligence", "AI Tools", "Prompt Engineering", "Software Development", "Web Development", "App Development",
      "Programming", "HTML & CSS", "JavaScript", "Python", "React", "Database", "UI/UX Design", "Graphic Design",
      "Video Editing", "Digital Marketing", "Content Creation", "Freelancing Basics", "Cyber Safety", "Technology & Innovation",
      "AI Image Create", "AI Coder", "Dropshipping", "Trading Education",
    ];
    expect(requiredSkills.every((name) => getSkillByName(name))).toBe(true);
  });

  it("includes all 138 Future Skills Hub entries and every legacy topic", () => {
    const futureSkillNames = SKILL_CATEGORIES.flatMap((category) => category.items);
    const topicNames = Object.values(SKILL_TOPIC_SECTIONS).flatMap((section) => section.items.map((item) => item.title));
    const requestedCareerSkills = SKILL_CATEGORIES.slice(-5).flatMap((category) => category.items);

    expect(futureSkillNames).toHaveLength(138);
    expect(requestedCareerSkills).toHaveLength(54);
    expect(requestedCareerSkills.every((name) => getSkillByName(name))).toBe(true);
    expect(topicNames).toHaveLength(63);
    expect(futureSkillNames.every((name) => getSkillByName(name))).toBe(true);
    expect(topicNames.every((name) => getSkillByName(name))).toBe(true);
  });

  it("includes every skill from both uploaded inventories without merging C and C++", () => {
    const firstInventory = PROMPT_SKILL_CATEGORIES.slice(0, 11).flatMap((category) => category.items);
    const secondInventory = PROMPT_SKILL_CATEGORIES.slice(11).flatMap((category) => category.items);
    const allBriefSkills = [...firstInventory, ...secondInventory];

    expect(firstInventory).toHaveLength(186);
    expect(secondInventory).toHaveLength(124);
    expect(allBriefSkills.every((name) => getSkillByName(name))).toBe(true);
    expect(getSkillByName("Online Marketing")).toBeDefined();
    expect(getSkillByName("C Programming")?.id).not.toBe(getSkillByName("C++ Programming")?.id);
  });

  it("keeps all four uploaded A–Z programs as complete, separately saved curricula", () => {
    expect(PROMPT_SKILL_PROGRAMS.map((program) => [program.name, program.modules.length])).toEqual([
      ["Vibe Coding Mastery", 34],
      ["Professional Video Editing Mastery", 36],
      ["Affiliate Marketing Professional Mastery", 34],
      ["Complete Online Marketing Mastery", 37],
    ]);
    for (const program of PROMPT_SKILL_PROGRAMS) {
      const skill = getSkillByName(program.name);
      expect(skill).toBeDefined();
      if (!skill) continue;
      expect(skill.lessons.map((lesson) => lesson.title)).toEqual(program.modules);
      expect(skill.practiceTasks).toEqual(program.practiceTasks);
    }
  });

  it("connects every Feature Universe entry and Home Skill to every unique Skill mode", () => {
    const featureNames = FEATURE_GROUPS.flatMap((group) => group.items);
    const homeSkillNames = ["Languages Learning", "Graphics Design", "Freelancing", "Web & Apps Development", "Trading Education", "AI Image Create", "AI Coder", "Dropshipping"];
    const ids = SKILL_REGISTRY.map((skill) => skill.id);
    const paths = SKILL_REGISTRY.map((skill) => skillPath(skill));

    expect(featureNames.every((name) => getSkillByName(name))).toBe(true);
    expect(homeSkillNames.every((name) => getSkillByName(name))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
    const actionPaths = SKILL_REGISTRY.flatMap((skill) => SKILL_PRIMARY_ACTIONS.map((action) => skillPath(skill, action.key)));
    expect(new Set(actionPaths).size).toBe(actionPaths.length);
  });

  it("gives every registered Skill all four requested actions and complete lesson/workspace data", () => {
    expect(SKILL_PRIMARY_ACTIONS.map((action) => action.key)).toEqual(["learn", "practice-ai", "practice", "create"]);
    expect(SKILL_PRIMARY_ACTIONS.map((action) => action.label)).toEqual(["AI দিয়ে শিখো", "AI দিয়ে Practice", "নিজে Practice", "নিজে করো / Workspace"]);
    expect(SKILL_REGISTRY.length).toBeGreaterThan(150);
    expect(new Set(SKILL_REGISTRY.map((skill) => skill.workspaceLabel)).size).toBe(SKILL_REGISTRY.length);
    expect(SKILL_REGISTRY.every((skill) => {
      const program = PROMPT_SKILL_PROGRAMS.find((item) => item.name === skill.name);
      const expectedLessons = program?.modules.length ?? (skill.id === "video-editing" ? 46 : skill.id === "vibe-coding" ? 10 : 6);
      return skill.lessons.length === expectedLessons && skill.practiceTasks.length > 0 && skill.tools.length > 0 && skill.workspaceLabel.length > 0;
    })).toBe(true);
    expect(SKILL_REGISTRY.every((skill) => skill.workspaceProfile.primaryLabel.length > 0 && skill.workspaceProfile.secondaryLabel.length > 0 && skill.workspaceProfile.checklist.length > 0)).toBe(true);
    expect(SKILL_REGISTRY.every((skill) => new Set(skill.lessons.map((lesson) => lesson.title)).size === skill.lessons.length)).toBe(true);
    expect(SKILL_REGISTRY.every((skill) => skill.lessons.every((lesson) => lesson.objectives.length > 0 && lesson.steps.length > 0 && lesson.practice.length > 0 && lesson.quiz.options.length >= 3))).toBe(true);
    expect(SKILL_REGISTRY.every((skill) => skill.lessons.every((lesson) => lesson.example.includes(lesson.title) && lesson.practice.includes(lesson.title)))).toBe(true);
  });

  it("provides the requested 46 Video Editing lessons with practice, examples, and AI help", () => {
    const lessons = getSkillByName("Video Editing")?.lessons ?? [];
    expect(lessons).toHaveLength(46);
    expect(lessons[0]?.title).toBe("Introduction to Video Editing");
    expect(lessons[45]?.title).toBe("Final Project and Exporting");
    expect(lessons.every((lesson) => Boolean(lesson.explanation && lesson.aiHelpPrompt && lesson.practice && lesson.example && lesson.steps.length > 0))).toBe(true);
  });

  it("provides dedicated learning sequences and tools for core Skills from the request", () => {
    expect(getSkillByName("Prompt Engineering")?.lessons.map((lesson) => lesson.title)).toEqual([
      "নির্দেশ ও প্রত্যাশিত ফল",
      "Context ও reference example",
      "সীমা ও negative instruction",
      "Structured output schema",
      "Test case দিয়ে prompt যাচাই",
      "Quality rubric দিয়ে iterate",
    ]);
    expect(getSkillByName("Python")?.workspaceProfile.exportExtension).toBe("py");
    expect(getSkillByName("HTML & CSS")?.workspaceProfile.previewMode).toBe("html");
    expect(getSkillByName("Database")?.workspaceProfile.exportExtension).toBe("sql");
    expect(getSkillByName("Fast Reading")?.lessons[0].title).toBe("Fast Reading: শেখার লক্ষ্য ও বর্তমান baseline");
    expect(getSkillByName("AI Camera Learning")?.lessons[0].title).toBe("AI Camera Learning: Learner task ও AI fit");
    expect(getSkillByName("Frontend Development")?.lessons[0].title).toBe("Frontend Development: Page structure ও semantic HTML");
  });

  it("includes the 10 progressive Vibe Coding levels and a safe project workspace", () => {
    const skill = getSkillByName("Vibe Coding");
    expect(skill?.lessons).toHaveLength(10);
    expect(skill?.lessons.map((lesson) => lesson.title)).toEqual([
      "Level 1 · Vibe Coding Fundamentals",
      "Level 2 · Tools and Environment",
      "Level 3 · Prompt Engineering for Coding",
      "Level 4 · UI/UX Development",
      "Level 5 · Frontend Development",
      "Level 6 · Backend Development",
      "Level 7 · Database and Authentication",
      "Level 8 · Real AI Integration",
      "Level 9 · Real Project Development",
      "Level 10 · Testing and Deployment",
    ]);
    expect(skill?.workspaceKind).toBe("code");
    expect(skill?.workspaceLabel).toBe("Vibe Coding · Project Builder");
  });


  it("keeps exactly 25 Master Skills and registers the three future coding additions", () => {
    expect(MASTER_SKILL_ENTRIES).toHaveLength(25);
    expect(MASTER_SKILL_ENTRIES.slice(-3).map((item) => item.title)).toEqual([
      "Programming Languages", "Database Development", "API Development",
    ]);
    expect(["Programming Languages", "Database Development", "API Development"].every((name) => getSkillByName(name))).toBe(true);
  });

  it("provides a ten-step self-guided coding path with frontend, backend, database and REST API coverage", () => {
    expect(PROGRAMMING_STAGES).toHaveLength(10);
    expect(PROGRAMMING_STAGES[0].topics.join(" ")).toMatch(/HTML.*CSS.*JavaScript.*Python/);
    expect(PROGRAMMING_STAGES.slice(1, 4).every((stage) => stage.group.startsWith("FRONTEND"))).toBe(true);
    expect(PROGRAMMING_STAGES.slice(4, 7).every((stage) => stage.group.startsWith("BACKEND"))).toBe(true);
    expect(PROGRAMMING_STAGES.slice(7, 9).every((stage) => stage.group.startsWith("DATABASE"))).toBe(true);
    expect(PROGRAMMING_STAGES[9].topics.join(" ")).toMatch(/REST API/);
  });

  it("restores the saved lesson and its level instead of resetting to Beginner", () => {
    const skill = getSkillByName("Prompt Engineering");
    expect(skill).toBeDefined();
    if (!skill) return;
    const savedLesson = skill.lessons.find((lesson) => lesson.level === "advanced");
    expect(savedLesson).toBeDefined();
    if (!savedLesson) return;
    expect(getSkillResumeTarget(skill, savedLesson.id)).toEqual({ lessonId: savedLesson.id, level: "advanced" });
    expect(getSkillResumeTarget(skill, null)).toEqual({ lessonId: "", level: "beginner" });
  });

  it("covers the app's specialized Skills, including safe cyber, finance, and media workspaces", () => {
    expect(getSkillByName("AI Coder")?.workspaceKind).toBe("code");
    expect(getSkillByName("AI Image Create")?.workspaceKind).toBe("design");
    expect(getSkillByName("Trading Education")?.workspaceKind).toBe("finance");
    expect(getSkillByName("Cyber Safety")?.workspaceKind).toBe("cyber");
    expect(getSkillByName("Video Editing")?.workspaceKind).toBe("media");
  });
});