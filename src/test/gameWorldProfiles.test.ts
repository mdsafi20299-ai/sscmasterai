import { describe, expect, it } from "vitest";
import { CORE_GAME_COUNT, FUN_GAME_CATALOG } from "@/data/funGamesCatalog";
import { GAME_WORLD_PROFILES } from "@/data/gameWorldProfiles";

describe("100-game world catalogue", () => {
  it("exposes 100 curated games in the main hub", () => {
    expect(CORE_GAME_COUNT).toBe(100);
    expect(FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT)).toHaveLength(100);
    expect(new Set(FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT).map((game) => game.id)).size).toBe(100);
  });

  it("provides a distinct world identity and palette for every core game", () => {
    const coreIds = new Set(FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT).map((game) => game.id));
    const profiles = GAME_WORLD_PROFILES.filter((profile) => coreIds.has(profile.gameId));
    expect(profiles).toHaveLength(100);
    expect(new Set(profiles.map((profile) => profile.world)).size).toBe(100);
    expect(new Set(profiles.map((profile) => profile.palette.join("|"))).size).toBe(100);
    expect(profiles.every((profile) => profile.levelCount >= 6 && profile.stageNames.length === profile.levelCount)).toBe(true);
  });
});
