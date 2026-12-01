export const GRAMMAR_LEVELS = ["V1", "V2", "V3", "V4", "V5", "V6"] as const;

export const GRAMMAR_TOPICS = [
  "Parts of Speech",
  "Tense",
  "Article",
  "Preposition",
  "Voice Change",
  "Narration",
  "Right Form of Verbs",
  "Transformation of Sentences",
  "Completing Sentences",
  "Sentence Correction",
  "Subject-Verb Agreement",
  "Conditional Sentences",
  "Punctuation",
  "Appropriate Connectors",
] as const;

const normalizeMeaning = (value: string) => value.trim().replace(/[।.!?]+$/u, "").toLocaleLowerCase();

export const isMeaningAnswerCorrect = (answer: string, expected: string) =>
  normalizeMeaning(answer) === normalizeMeaning(expected);