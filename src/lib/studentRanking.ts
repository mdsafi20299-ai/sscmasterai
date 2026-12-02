import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type RankingPeriod = "week" | "month" | "all";
export type RankingCategory = "overall" | "learning" | "practice" | "project" | "achievement";
export type RankingScope = "national" | "division" | "district";
export type RankingEntry = {
  rank: number;
  name: string;
  student_id: string | null;
  batch: string | null;
  avatar_url: string | null;
  details_public: boolean;
  division: string | null;
  district: string | null;
  xp: number;
  verified_activities: number;
  coin_balance: number;
  is_me: boolean;
};
export type RankingResult = { entries: RankingEntry[]; myRank: number | null; myXp: number; myStudentId: string | null; totalCount: number };

export const BANGLADESH_DIVISIONS = ["Barishal", "Chattogram", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"] as const;

export const DISTRICTS_BY_DIVISION: Record<(typeof BANGLADESH_DIVISIONS)[number], string[]> = {
  Barishal: ["Barguna", "Barishal", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur"],
  Chattogram: ["Bandarban", "Brahmanbaria", "Chandpur", "Chattogram", "Cumilla", "Cox’s Bazar", "Feni", "Khagrachhari", "Lakshmipur", "Noakhali", "Rangamati"],
  Dhaka: ["Dhaka", "Faridpur", "Gazipur", "Gopalganj", "Kishoreganj", "Madaripur", "Manikganj", "Munshiganj", "Narayanganj", "Narsingdi", "Rajbari", "Shariatpur", "Tangail"],
  Khulna: ["Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Khulna", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira"],
  Mymensingh: ["Jamalpur", "Mymensingh", "Netrokona", "Sherpur"],
  Rajshahi: ["Bogura", "Joypurhat", "Naogaon", "Natore", "Chapainawabganj", "Pabna", "Rajshahi", "Sirajganj"],
  Rangpur: ["Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Rangpur", "Thakurgaon"],
  Sylhet: ["Habiganj", "Moulvibazar", "Sunamganj", "Sylhet"],
};

const isRecord = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const asString = (value: Json | undefined) => typeof value === "string" ? value : "";
const asNumber = (value: Json | undefined) => typeof value === "number" && Number.isFinite(value) ? value : 0;

export const parseRankingResult = (value: Json): RankingResult => {
  if (!isRecord(value)) return { entries: [], myRank: null, myXp: 0, myStudentId: null, totalCount: 0 };
  const entries = Array.isArray(value.entries) ? value.entries.flatMap((row) => {
    if (!isRecord(row)) return [];
    return [{
      rank: asNumber(row.rank), name: asString(row.name),
      student_id: typeof row.student_id === "string" ? row.student_id : null,
      batch: typeof row.batch === "string" ? row.batch : null,
      avatar_url: typeof row.avatar_url === "string" ? row.avatar_url : null,
      details_public: row.details_public === true,
      division: typeof row.division === "string" ? row.division : null,
      district: typeof row.district === "string" ? row.district : null,
      xp: asNumber(row.xp), verified_activities: asNumber(row.verified_activities),
      coin_balance: asNumber(row.coin_balance), is_me: row.is_me === true,
    }];
  }) : [];
  return {
    entries,
    myRank: typeof value.my_rank === "number" ? value.my_rank : null,
    myXp: asNumber(value.my_xp),
    myStudentId: typeof value.my_student_id === "string" ? value.my_student_id : null,
    totalCount: asNumber(value.total_count),
  };
};

export type RankingFilters = {
  period: RankingPeriod;
  category: RankingCategory;
  scope: RankingScope;
  division: string | null;
  district: string | null;
  batch: string | null;
  offset: number;
};

export const buildStudentRankingRpcArgs = (filters: RankingFilters) => ({
    _period: filters.period,
    _category: filters.category,
    _scope: filters.scope,
    _division: filters.division,
    _district: filters.district,
    _batch: filters.batch,
    _limit: 25,
    _offset: filters.offset,
});

export const fetchStudentRanking = async (filters: RankingFilters) => {
  const { data, error } = await supabase.rpc("get_student_ranking_filtered", buildStudentRankingRpcArgs(filters));
  if (error) throw error;
  return parseRankingResult(data);
};