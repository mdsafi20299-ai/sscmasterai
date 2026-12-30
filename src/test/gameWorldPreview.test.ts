import { describe, expect, it } from "vitest";
import { CORE_GAME_COUNT } from "@/data/funGamesCatalog";
import { GAME_WORLD_PROFILES } from "@/data/gameWorldProfiles";

describe("five-game 3D world registry", () => {
  it("keeps the curated hub at exactly five games", () => {
    expect(CORE_GAME_COUNT).toBe(5);
  });

  it("provides one individually named world profile for every core game", () => {
    expect(GAME_WORLD_PROFILES).toHaveLength(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.gameId)).size).toBe(CORE_GAME_COUNT);
    expect(new Set(GAME_WORLD_PROFILES.map((profile) => profile.world)).size).toBe(CORE_GAME_COUNT);
  });

  it("gives every game a distinct visual palette and a defined camera", () => {
    const palettes = GAME_WORLD_PROFILES.map((profile) => profile.palette.join("|"));
    expect(new Set(palettes).size).toBe(CORE_GAME_COUNT);
    expect(GAME_WORLD_PROFILES.every((profile) => Boolean(profile.camera && profile.visualStyle && profile.hero))).toBe(true);
  });

  it("uses the Three.js world engine for all five flagship games", () => {
    expect(GAME_WORLD_PROFILES.every((profile) => profile.engine === "three-dimensional")).toBe(true);
  });

  it("keeps every game profile playable with a staged progression plan", () => {
    expect(GAME_WORLD_PROFILES.every((profile) =>
      profile.levelCount >= 6 &&
      profile.stageNames.length === profile.levelCount &&
      profile.missionArc.length >= 3 &&
      profile.equipment.length > 0
    )).toBe(true);
  });
});
