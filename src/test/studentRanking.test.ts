import { describe, expect, it } from "vitest";
import { BANGLADESH_DIVISIONS, DISTRICTS_BY_DIVISION, parseRankingResult } from "@/lib/studentRanking";
import type { Json } from "@/integrations/supabase/types";

describe("Bangladesh student ranking", () => {
  it("covers all eight divisions and 64 unique districts", () => {
    const districts = Object.values(DISTRICTS_BY_DIVISION).flat();
    expect(BANGLADESH_DIVISIONS).toHaveLength(8);
    expect(districts).toHaveLength(64);
    expect(new Set(districts).size).toBe(64);
    expect(DISTRICTS_BY_DIVISION.Rajshahi).toContain("Chapainawabganj");
  });

  it("uses server-provided XP rank fields without inventing sample students", () => {
    const parsed = parseRankingResult({
      entries: [{ rank: 1, name: "Student A", division: "Dhaka", district: "Dhaka", xp: 20, verified_activities: 2, coin_balance: 900, is_me: true }],
      my_rank: 1,
      my_xp: 20,
      total_count: 1,
    } as Json);
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.entries[0]?.xp).toBe(20);
    expect(parsed.entries[0]?.coin_balance).toBe(900);
    expect(parseRankingResult({ entries: [], my_rank: null, my_xp: null, total_count: 0 } as Json).entries).toEqual([]);
  });
});