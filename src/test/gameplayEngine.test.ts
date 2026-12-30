import { describe, expect, it } from "vitest";
import { CORE_GAME_COUNT, GAME_ART, getGameChallenge } from "@/data/gameplayEngine";
import { FUN_GAME_CATALOG } from "@/data/funGamesCatalog";
import { GAME_WORLD_PROFILES } from "@/data/gameWorldProfiles";

describe("SSC Master AI core game pack", () => {
  it("creates a complete universe profile for every catalog game", () => {
    const coreCatalog = FUN_GAME_CATALOG.slice(0, CORE_GAME_COUNT);
    expect(GAME_WORLD_PROFILES).toHaveLength(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.gameId)).size).toBe(CORE_GAME_COUNT);
    expect(GAME_WORLD_PROFILES.every((profile) => profile.world && profile.city && profile.district && profile.hero && profile.companion && profile.signatureAbility && profile.gameplay && profile.missionArc.length >= 5 && profile.stageNames.length === profile.levelCount && profile.equipment.length >= 2 && profile.levelCount >= 6)).toBe(true);
    expect(GAME_WORLD_PROFILES.map((profile) => profile.gameId)).toEqual(coreCatalog.map((game) => game.id));
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.world)).size).toBe(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.city)).size).toBe(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.hero)).size).toBe(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.signatureAbility)).size).toBe(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.palette.join("-"))).size).toBe(CORE_GAME_COUNT);

  });


  it("exposes exactly five curated games and keeps the full catalog IDs unique", () => {
    expect(CORE_GAME_COUNT).toBe(5);
    expect(CORE_GAME_COUNT).toBeLessThanOrEqual(FUN_GAME_CATALOG.length);
    expect(new Set(FUN_GAME_CATALOG.map((game) => game.id)).size).toBe(FUN_GAME_CATALOG.length);
  });

  it("builds a playable, answerable challenge for each core game", () => {
    for (const game of FUN_GAME_CATALOG) {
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
