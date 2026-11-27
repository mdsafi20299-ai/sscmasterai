import { describe, expect, it } from "vitest";
import { FEATURE_GROUPS, SKILL_CATEGORIES } from "@/data/futureSkills";
import { SKILL_TOPIC_SECTIONS } from "@/data/skillTopics";
import { getSkillByName, SKILL_PRIMARY_ACTIONS, SKILL_REGISTRY, skillPath } from "@/data/skillRegistry";

describe("all-Skills learning and creation registry", () => {
  it("includes all 84 Future Skills Hub entries and every legacy topic", () => {
    const futureSkillNames = SKILL_CATEGORIES.flatMap((category) => category.items);
    const topicNames = Object.values(SKILL_TOPIC_SECTIONS).flatMap((section) => section.items.map((item) => item.title));

    expect(futureSkillNames).toHaveLength(84);
    expect(topicNames).toHaveLength(63);
    expect(futureSkillNames.every((name) => getSkillByName(name))).toBe(true);
    expect(topicNames.every((name) => getSkillByName(name))).toBe(true);
  });

  it("connects every Feature Universe entry and Home Skill to a unique Learn/Create route", () => {
    const featureNames = FEATURE_GROUPS.flatMap((group) => group.items);
    const homeSkillNames = ["Languages Learning", "Graphics Design", "Freelancing", "Web & Apps Development", "Trading Education", "AI Image Create", "AI Coder", "Dropshipping"];
    const ids = SKILL_REGISTRY.map((skill) => skill.id);
    const paths = SKILL_REGISTRY.map((skill) => skillPath(skill));

    expect(featureNames.every((name) => getSkillByName(name))).toBe(true);
    expect(homeSkillNames.every((name) => getSkillByName(name))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("gives every registered Skill exactly the two requested actions and complete lesson/workspace data", () => {
    expect(SKILL_PRIMARY_ACTIONS.map((action) => action.key)).toEqual(["learn", "create"]);
    expect(SKILL_PRIMARY_ACTIONS.map((action) => action.label)).toEqual(["শিখো", "নিজে বানাও"]);
    expect(SKILL_REGISTRY.length).toBeGreaterThan(150);
    expect(SKILL_REGISTRY.every((skill) => skill.lessons.length === 6 && skill.tools.length > 0 && skill.workspaceLabel.length > 0)).toBe(true);
    expect(SKILL_REGISTRY.every((skill) => skill.lessons.every((lesson) => lesson.objectives.length > 0 && lesson.steps.length > 0 && lesson.practice.length > 0 && lesson.quiz.options.length >= 3))).toBe(true);
  });

  it("covers the app's specialized Skills, including safe cyber, finance, and media workspaces", () => {
    expect(getSkillByName("AI Coder")?.workspaceKind).toBe("code");
    expect(getSkillByName("AI Image Create")?.workspaceKind).toBe("design");
    expect(getSkillByName("Trading Education")?.workspaceKind).toBe("finance");
    expect(getSkillByName("Cyber Safety")?.workspaceKind).toBe("cyber");
    expect(getSkillByName("Video Editing")?.workspaceKind).toBe("media");
  });
});