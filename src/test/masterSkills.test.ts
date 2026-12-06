import { describe, expect, it } from "vitest";
import { SKILL_REGISTRY } from "@/data/skillRegistry";
import { SKILL_CERTIFICATE_GROUPS } from "@/data/certificateSubjects";
import { getMasterSkillCertificatePath, getMasterSkillProgress, MASTER_SKILL_ENTRIES, resolveMasterSkills } from "@/data/masterSkills";

describe("SSC Master AI curated Master Skills", () => {
  it("keeps the approved 18 Skill choices in their requested order", () => {
    expect(MASTER_SKILL_ENTRIES.map((entry) => entry.title)).toEqual([
      "Vibe Coding",
      "Web Development",
      "Python & AI Programming",
      "Prompt Engineering & Generative AI Tools",
      "Cybersecurity & Cyber Safety",
      "Video Editing",
      "Graphics Design & Social Media Creatives",
      "UI/UX Design & Mobile App Prototyping",
      "Motion Graphics & 2D Animation",
      "Digital Marketing & SEO",
      "Affiliate Marketing",
      "Social Media Marketing",
      "Freelancing & Marketplace Mastery",
      "Content Creation & Script Writing",
      "E-commerce & F-commerce Business",
      "English Speaking & Business Communication",
      "Data Analysis & Excel/Google Sheets",
      "Mobile App Development",
    ]);
  });

  it("routes all 18 choices to distinct existing registry entries", () => {
    const resolved = resolveMasterSkills(SKILL_REGISTRY);
    expect(resolved).toHaveLength(18);
    expect(new Set(resolved.map((entry) => entry.skill.id)).size).toBe(18);
    expect(resolved.every((entry) => entry.skill.lessons.length > 0 && entry.skill.workspaceProfile.checklist.length > 0)).toBe(true);
  });

  it("maps the 18 Skills to their appropriate shared Workspace types", () => {
    expect(resolveMasterSkills(SKILL_REGISTRY).map((entry) => entry.skill.workspaceKind)).toEqual([
      "code", "code", "code", "prompt", "cyber", "media", "design", "design", "media",
      "planner", "planner", "planner", "planner", "content", "finance", "content", "research", "code",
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