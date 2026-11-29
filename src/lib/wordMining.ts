export const GRAMMAR_LEVELS = ["V1", "V2", "V3", "V4", "V5", "V6"] as const;

const normalizeMeaning = (value: string) => value.trim().replace(/[।.!?]+$/u, "").toLocaleLowerCase();

export const isMeaningAnswerCorrect = (answer: string, expected: string) =>
  normalizeMeaning(answer) === normalizeMeaning(expected);