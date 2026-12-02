export const GRAMMAR_LEVELS = ["V0", "V1", "V2", "V3", "V4", "V5"] as const;

export const ENGLISH_TENSES = [
  { name: "Present Indefinite", bengali: "বর্তমান সাধারণ", structure: "Subject + V1 (he/she/it হলে V1+s/es)" },
  { name: "Present Continuous", bengali: "বর্তমান ঘটমান", structure: "Subject + am/is/are + V-ing" },
  { name: "Present Perfect", bengali: "পুরাঘটিত বর্তমান", structure: "Subject + have/has + V3" },
  { name: "Present Perfect Continuous", bengali: "পুরাঘটিত ঘটমান বর্তমান", structure: "Subject + have/has been + V-ing + since/for" },
  { name: "Past Indefinite", bengali: "অতীত সাধারণ", structure: "Subject + V2" },
  { name: "Past Continuous", bengali: "অতীত ঘটমান", structure: "Subject + was/were + V-ing" },
  { name: "Past Perfect", bengali: "পুরাঘটিত অতীত", structure: "Subject + had + V3" },
  { name: "Past Perfect Continuous", bengali: "পুরাঘটিত ঘটমান অতীত", structure: "Subject + had been + V-ing + since/for" },
  { name: "Future Indefinite", bengali: "ভবিষ্যৎ সাধারণ", structure: "Subject + will + V1" },
  { name: "Future Continuous", bengali: "ভবিষ্যৎ ঘটমান", structure: "Subject + will be + V-ing" },
  { name: "Future Perfect", bengali: "পুরাঘটিত ভবিষ্যৎ", structure: "Subject + will have + V3" },
  { name: "Future Perfect Continuous", bengali: "পুরাঘটিত ঘটমান ভবিষ্যৎ", structure: "Subject + will have been + V-ing + since/for" },
] as const;

export const GRAMMAR_TOPICS = [
  "Parts of Speech",
  "Tense",
  "Article",
  "Preposition",
  "Conjunction",
  "Pronoun",
  "Adjective",
  "Adverb",
  "Voice Change",
  "Narration",
  "Right Form of Verbs",
  "Subject-Verb Agreement",
  "Sentence Structure",
  "Conditional Sentences",
  "Tag Questions",
  "Degree",
  "Modals",
  "Punctuation",
  "Completing Sentences",
  "Clauses and Phrases",
  "Transformation of Sentences",
  "Sentence Correction",
  "Appropriate Connectors",
  "Synonyms and Antonyms",
  "Phrasal Verbs",
] as const;

const normalizeMeaning = (value: string) => value.trim().replace(/[।.!?]+$/u, "").toLocaleLowerCase();

export const isMeaningAnswerCorrect = (answer: string, expected: string) =>
  normalizeMeaning(answer) === normalizeMeaning(expected);