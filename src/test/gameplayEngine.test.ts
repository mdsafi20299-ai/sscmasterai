import { describe, expect, it } from "vitest";
import { CORE_GAME_COUNT, GAME_ART, getGameChallenge } from "@/data/gameplayEngine";
import { FUN_GAME_CATALOG } from "@/data/funGamesCatalog";
import { GAME_WORLD_PROFILES } from "@/data/gameWorldProfiles";

describe("SSC Master AI core game pack", () => {
  it("creates a separate world, hero, gameplay identity and progression profile for each of the 100 core games", () => {
    expect(GAME_WORLD_PROFILES).toHaveLength(100);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.gameId)).size).toBe(100);
    expect(GAME_WORLD_PROFILES.every((profile) => profile.world && profile.hero && profile.gameplay && profile.levelCount >= 6)).toBe(true);
    expect(GAME_WORLD_PROFILES.map((profile) => profile.gameId)).toEqual(FUN_GAME_CATALOG.slice(0, 100).map((game) => game.id));
  });


  it("exposes exactly 100 curated core game entries", () => {
    expect(FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT)).toHaveLength(100);
    expect(new Set(FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT).map((game) => game.id)).size).toBe(100);
  });

  it("builds a playable, answerable challenge for each core game", () => {
    for (const game of FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT)) {
      const challenge = getGameChallenge(game, 1);
      expect(challenge.question.length).toBeGreaterThan(10);
      expect(challenge.choices).toContain(challenge.answer);
      expect(challenge.choices).toHaveLength(3);
    }
  });

  it("registers the generated game artwork", () => {
    expect(GAME_ART.hub).toMatch(/^https:\/\//);
    expect(GAME_ART.preview).toMatch(/^https:\/\//);
  });
});
