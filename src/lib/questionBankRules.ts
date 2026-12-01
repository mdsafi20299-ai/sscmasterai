import { years } from "@/data/sscData";

const verifiedSources = new Set(["board", "school", "cadet", "cadet_college"]);
const supportedQuestionTypes = new Set(["mcq", "cq", "sq"]);

export const isVerifiedOfficialQuestionSource = (payload: Record<string, unknown>): boolean =>
  payload.verifiedOfficial === true &&
  typeof payload.source === "string" &&
  verifiedSources.has(payload.source.trim().toLowerCase());

export const isQuestionBankYear = (value: string): boolean => years.includes(value);

export const getQuestionTypeFromParam = (value: string | null): string =>
  value && supportedQuestionTypes.has(value.toLowerCase()) ? value.toLowerCase() : "all";