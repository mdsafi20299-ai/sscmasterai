import { describe, expect, it } from "vitest";
import { SKILL_REGISTRY } from "@/data/skillRegistry";
import { SKILL_CERTIFICATE_GROUPS } from "@/data/certificateSubjects";
import { getMasterSkillCertificatePath, getMasterSkillProgress, MASTER_SKILL_ENTRIES, resolveMasterSkills } from "@/data/masterSkills";

describe("SSC Master AI curated Master Skills", () => {
  it("keeps the approved 25 Skill choices in their requested order", () => {
    expect(MASTER_SKILL_ENTRIES.map((entry) => entry.title)).toEqual([
      "Graphics Design",
      "Video Editing",
      "Web Development",
      "App Development",
      "Software Development",
      "AI Development",
      "UI/UX Design",
      "Game Development",
      "3D Design & Animation",
      "Animation & Motion Graphics",
      "Digital Marketing",
      "Content Creation",
      "Photography",
      "Audio Production",
      "Cybersecurity Education",
      "Data Science",
      "Programming",
      "Freelancing",
      "Office & Productivity",
      "Robotics & IoT",
      "AI Tools",
      "Vibe Coding",
      "Programming Languages",
      "Database Development",
      "API Development",
    ]);
  });

  it("routes all 25 choices to distinct existing registry entries", () => {
    const resolved = resolveMasterSkills(SKILL_REGISTRY);
    expect(resolved).toHaveLength(25);
    expect(new Set(resolved.map((entry) => entry.skill.id)).size).toBe(25);
    expect(resolved.every((entry) => entry.skill.lessons.length > 0 && entry.skill.workspaceProfile.checklist.length > 0)).toBe(true);
  });

  it("preserves the approved order when the published catalog arrives in a different order", () => {
    const catalog = [...SKILL_REGISTRY].reverse().filter((skill) =>
      ["ui-ux-design", "web-development", "graphic-design"].includes(skill.id),
    );
    expect(resolveMasterSkills(catalog).map((entry) => entry.title)).toEqual([
      "Graphics Design", "Web Development", "UI/UX Design",
    ]);
  });

  it("maps all 25 Skills to their appropriate shared Workspace types", () => {
    expect(resolveMasterSkills(SKILL_REGISTRY).map((entry) => entry.skill.workspaceKind)).toEqual([
      "design", "media", "code", "code", "code", "prompt", "design", "research", "design", "media",
      "planner", "content", "media", "media", "cyber", "research", "code", "planner", "planner", "research", "prompt", "code", "code", "code", "code",
    ]);
  });

  it("counts only unique completed lesson IDs from the current Skill course", () => {
    expect(getMasterSkillProgress(["lesson-1", "lesson-2"], ["lesson-1", "lesson-1", "old-lesson"])).toEqual({ completed: 1, total: 2, percentage: 50 });
    expect(getMasterSkillProgress([], ["old-lesson"])).toEqual({ completed: 0, total: 0, percentage: 0 });
  });

  it("links every Master Skill to an available skill certificate subject", () => {
    const subjects = new Set(SKILL_CERTIFICATE_GROUPS.flatMap((group) => group.skills));
    expect(MASTER_SKILL_ENTRIES.every((entry) => subjects.has(entry.certificateSubject))).toBe(true);
    const path = getMasterSkillCertificatePath("vibe-coding-mastery");
    expect(path).not.toBeNull();
    const query = new URLSearchParams(path?.split("?")[1] ?? "");
    expect(query.get("type")).toBe("skill");
    expect(query.get("subject")).toBe("Vibe Coding");
    expect(query.get("q")).toBe("Vibe Coding");
  });
});