export type VocabularySpeechPart = { text: string; lang: "en-US" | "bn-BD" };
export const vocabularySpeechParts = (word: string, meaning: string): VocabularySpeechPart[] => [
  { text: word.trim(), lang: "en-US" }, { text: meaning.trim(), lang: "bn-BD" },
].filter((part) => part.text.length > 0) as VocabularySpeechPart[];
