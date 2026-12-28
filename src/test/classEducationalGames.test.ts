import { describe, expect, it } from "vitest";
import { buildClassEducationalGames } from "@/data/classEducationalGames";

describe("class-wise educational game catalog", () => {
  it.each(Array.from({ length: 10 }, (_, index) => index + 1))("provides eight games and answerable rounds for Class %i", (grade) => {
    const games = buildClassEducationalGames(grade);
    expect(games).toHaveLength(8);
    expect(games.every((game) => game.classLevel === grade)).toBe(true);
    for (const game of games) {
      expect(game.questions.length).toBeGreaterThanOrEqual(5);
      for (const question of game.questions) {
        expect(question.choices).toContain(question.answer);
      }
    }
  });

  it("clamps invalid class selections to the supported 1–10 range", () => {
    expect(buildClassEducationalGames(0).every((game) => game.classLevel === 1)).toBe(true);
    expect(buildClassEducationalGames(11).every((game) => game.classLevel === 10)).toBe(true);
  });
});
