import { describe, expect, it } from "vitest";
import { FUN_GAME_CATALOG, CORE_GAME_COUNT } from "@/data/funGamesCatalog";
import { getClassGameTheme } from "@/data/classGameVariants";

describe("five-game flagship catalogue", () => {
  it("contains exactly five distinct games and no legacy class-game entries", () => {
    expect(FUN_GAME_CATALOG).toHaveLength(5);
    expect(CORE_GAME_COUNT).toBe(5);
    expect(new Set(FUN_GAME_CATALOG.map((game) => game.id)).size).toBe(5);
    expect(FUN_GAME_CATALOG.map((game) => game.title)).toEqual([
      "STREET FIGHTER · Arena",
      "AIR COMBAT · Flight School",
      "URBAN RIDER · Motorcycle Racing",
      "CITY GRAND PRIX · Car Racing",
      "THE LEARNING TRAIL · Adventure",
    ]);
  });

  it("keeps the learning game separate from the four action games", () => {
    expect(FUN_GAME_CATALOG.filter((game) => game.category === "Educational Game")).toHaveLength(1);
    expect(FUN_GAME_CATALOG.filter((game) => game.category === "Fun Game")).toHaveLength(4);
  });

  it("keeps class themes available without generating extra games", () => {
    expect(getClassGameTheme(1).name).not.toBe(getClassGameTheme(10).name);
  });
});
