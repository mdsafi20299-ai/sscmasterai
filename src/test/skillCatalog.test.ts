import { describe, expect, it } from "vitest";
import { lessonResourcesFromJson, mergeSkillCatalog } from "@/lib/skillCatalog";
import { getSkillById } from "@/data/skillRegistry";
import type { Json } from "@/integrations/supabase/types";

describe("published Skill catalog visibility", () => {
  it("does not resurrect a built-in Skill after Admin unpublishes its catalog entry", () => {
    const skill = getSkillById("prompt-engineering");
    expect(skill).toBeDefined();
    if (!skill) return;
    expect(mergeSkillCatalog([skill], [], [skill.id])).toEqual([]);
  });

  it("prefers a published catalog version over the built-in fallback with the same ID", () => {
    const fallback = getSkillById("prompt-engineering");
    expect(fallback).toBeDefined();
    if (!fallback) return;
    const published = { ...fallback, introduction: "Admin-published description" };
    const merged = mergeSkillCatalog([fallback], [published]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.introduction).toBe("Admin-published description");
  });

  it("keeps lesson resources on HTTPS links only", () => {
    const resources = lessonResourcesFromJson([
      { label: "Official tutorial", url: "https://example.test/tutorial", kind: "video" },
      { label: "Unsafe link", url: "javascript:alert(1)", kind: "article" },
    ] as Json);
    expect(resources).toEqual([{ label: "Official tutorial", url: "https://example.test/tutorial", kind: "video" }]);
  });
});