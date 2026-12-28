import { describe, expect, it } from "vitest";
import { CORE_GAME_COUNT, GAME_ART, getGameChallenge } from "@/data/gameplayEngine";
import { FUN_GAME_CATALOG } from "@/data/funGamesCatalog";

describe("SSC Master AI core game pack", () => {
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
