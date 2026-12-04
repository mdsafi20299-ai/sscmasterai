import { describe, expect, it } from "vitest";
import { HOME_FEATURE_ICON_KEYS } from "@/data/homeFeatureIcons";
import { HOME_FEATURE_IMAGES } from "@/data/homeFeatureImages";

describe("Home feature artwork", () => {
  it("provides a different bundled image for each of the 35 Home options", () => {
    const imageIds = Object.keys(HOME_FEATURE_IMAGES);
    expect(imageIds).toHaveLength(35);
    expect(imageIds.sort()).toEqual(Object.keys(HOME_FEATURE_ICON_KEYS).sort());
    expect(new Set(Object.values(HOME_FEATURE_IMAGES)).size).toBe(35);
  });
});