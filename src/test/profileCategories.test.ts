import { describe, expect, it } from "vitest";
import { PROFILE_CATEGORIES, PROFILE_CATEGORY_ORDER } from "@/data/profileCategories";

const allItems = PROFILE_CATEGORY_ORDER.flatMap((id) =>
  PROFILE_CATEGORIES[id].groups.flatMap((group) => group.items),
);

describe("Profile category navigation", () => {
  it("keeps the requested HOME, AI, PREMIUM order", () => {
    expect(PROFILE_CATEGORY_ORDER).toEqual(["home", "ai", "premium"]);
  });

  it("uses unique option names instead of repeating shortcuts", () => {
    const labels = allItems.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("points every visible option to an app screen or supported app view", () => {
    expect(allItems.every((item) => item.route.startsWith("/"))).toBe(true);
  });
});