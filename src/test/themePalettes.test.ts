import { describe, expect, it } from "vitest";
import { SHELL_PRESETS } from "@/lib/shellTheme";

describe("Theme Studio palette collection", () => {
  it("provides the 51 palettes shown across the four reference groups", () => {
    expect(SHELL_PRESETS).toHaveLength(51);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "gradient")).toHaveLength(12);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "nature")).toHaveLength(12);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "character")).toHaveLength(15);
    expect(SHELL_PRESETS.filter((palette) => palette.category === "color")).toHaveLength(12);
  });

  it("keeps palette IDs unique and all four swatches valid", () => {
    const ids = SHELL_PRESETS.map((palette) => palette.id);
    expect(new Set(ids).size).toBe(51);
    expect(SHELL_PRESETS.every((palette) => palette.colors.length === 4 && palette.colors.every((color) => /^#[\da-f]{6}$/i.test(color)))).toBe(true);
  });
});