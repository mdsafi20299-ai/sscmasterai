import { describe, expect, it } from "vitest";
import { HOME_FEATURE_ICON_KEYS } from "@/data/homeFeatureIcons";

describe("Home feature icon assignments", () => {
  it("gives each of the 35 Home features its own icon", () => {
    const assignedIcons = Object.values(HOME_FEATURE_ICON_KEYS);
    expect(Object.keys(HOME_FEATURE_ICON_KEYS)).toHaveLength(35);
    expect(new Set(assignedIcons).size).toBe(35);
  });
});