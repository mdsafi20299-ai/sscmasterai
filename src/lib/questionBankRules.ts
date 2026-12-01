import { years } from "@/data/sscData";

const verifiedSources = new Set(["board", "school", "cadet", "cadet_college"]);

export const isVerifiedOfficialQuestionSource = (payload: Record<string, unknown>): boolean =>
  payload.verifiedOfficial === true &&
  typeof payload.source === "string" &&
  verifiedSources.has(payload.source.trim().toLowerCase());

export const isQuestionBankYear = (value: string): boolean => years.includes(value);