import { describe, expect, it } from "vitest";
import { buildClassGameVariants, getClassGameTheme } from "@/data/classGameVariants";

describe("class-specific game catalogues", () => {
  it("creates distinct fun and other game entries for every class", () => {
    for (let grade = 1; grade <= 10; grade += 1) {
      const fun = buildClassGameVariants(grade, "Fun Game");
      const other = buildClassGameVariants(grade, "Others Game");
      expect(fun.length).toBeGreaterThan(0);
      expect(other.length).toBeGreaterThan(0);
      expect(fun.every((game) => game.title.includes(`Class ${grade}`))).toBe(true);
      expect(other.every((game) => game.title.includes(`Class ${grade}`))).toBe(true);
      expect(new Set([...fun, ...other].map((game) => game.id)).size).toBe(fun.length + other.length);
    }
  });

  it("keeps category filtering separate and changes the class theme", () => {
    expect(buildClassGameVariants(4, "Fun Game").every((game) => game.category === "Fun Game")).toBe(true);
    expect(buildClassGameVariants(4, "Others Game").every((game) => game.category === "Others Game")).toBe(true);
    expect(getClassGameTheme(1).name).not.toBe(getClassGameTheme(10).name);
  });
});
