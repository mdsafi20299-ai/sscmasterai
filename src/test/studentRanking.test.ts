import { describe, expect, it } from "vitest";
import { BANGLADESH_DIVISIONS, buildStudentRankingRpcArgs, DISTRICTS_BY_DIVISION, parseRankingResult } from "@/lib/studentRanking";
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
      entries: [{ rank: 1, name: "Student A", student_id: "SSC-2027-000001", batch: "2027", avatar_url: "https://example.test/avatar.jpg", details_public: true, division: "Dhaka", district: "Dhaka", xp: 20, verified_activities: 2, coin_balance: 900, is_me: true }],
      my_rank: 1,
      my_xp: 20,
      my_student_id: "SSC-2027-000001",
      total_count: 1,
    } as Json);
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.entries[0]?.xp).toBe(20);
    expect(parsed.entries[0]?.coin_balance).toBe(900);
    expect(parsed.entries[0]?.student_id).toBe("SSC-2027-000001");
    expect(parsed.entries[0]?.batch).toBe("2027");
    expect(parsed.myStudentId).toBe("SSC-2027-000001");
    expect(parseRankingResult({ entries: [], my_rank: null, my_xp: null, total_count: 0 } as Json).entries).toEqual([]);
  });

  it("sends the selected SSC batch to the server so that ranks are recalculated", () => {
    const args = buildStudentRankingRpcArgs({ period: "all", category: "overall", scope: "national", division: null, district: null, batch: "2027", offset: 0 });
    expect(args._batch).toBe("2027");
    expect(args._limit).toBe(25);
  });
});