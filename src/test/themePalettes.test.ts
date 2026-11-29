import { describe, expect, it } from "vitest";
import { SHELL_PRESETS, THEME_CATEGORIES } from "@/lib/shellTheme";

describe("Theme Studio palette collection", () => {
  it("keeps the original reference palettes and adds the requested theme collections", () => {
    expect(SHELL_PRESETS).toHaveLength(66);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "gradient")).toHaveLength(12);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "nature")).toHaveLength(12);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "character")).toHaveLength(15);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "solid")).toHaveLength(12);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "premium")).toHaveLength(3);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "neon")).toHaveLength(3);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "glass")).toHaveLength(3);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "minimal")).toHaveLength(3);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "dark")).toHaveLength(3);
    expect(THEME_CATEGORIES.map(({ id }) => id)).toEqual(["all", "gradient", "nature", "character", "solid", "premium", "neon", "glass", "minimal", "dark", "custom"]);
  });

  it("keeps palette IDs unique and all four swatches valid", () => {
    const ids = SHELL_PRESETS.map((palette) => palette.id);
    expect(new Set(ids).size).toBe(66);
    expect(SHELL_PRESETS.every((palette) => palette.colors.length === 4 && palette.colors.every((color) => /^#[\da-f]{6}$/i.test(color)))).toBe(true);
  });
});