import { afterEach, describe, expect, it } from "vitest";
import { applyShellSettings, readCustomShellPresets, SHELL_PRESETS, THEME_CATEGORIES, saveCustomShellPreset } from "@/lib/shellTheme";

describe("Theme Studio palette collection", () => {
  afterEach(() => {
    localStorage.removeItem("ssc-custom-shell-themes-v1");
    localStorage.removeItem("ssc-shell-theme-v1");
  });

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

  it("saves and applies a valid custom palette", () => {
    const palette = { id: "custom-test", name: "My Palette", description: "Test palette", category: "custom" as const, colors: ["#112233", "#445566", "#778899", "#AABBCC"] as [string, string, string, string] };
    expect(saveCustomShellPreset(palette)).toHaveLength(1);
    expect(readCustomShellPresets()).toEqual([palette]);
    expect(applyShellSettings({ preset: palette.id, header: "palette", footer: "palette", screen: "palette" }).preset).toBe(palette.id);
  });
});