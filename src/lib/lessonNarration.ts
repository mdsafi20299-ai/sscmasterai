export type SubtitleWord = { before: string; active: string; after: string };
export type CaptionProgress = { sentenceIndex: number; charIndex: number };

export const splitNarrationText = (text: string) => text
  .replace(/```[\s\S]*?```/g, " ")
  .replace(/^\s{0,3}#{1,6}\s*/gm, "")
  .replace(/[*_`>]/g, "")
  .replace(/\s+/g, " ")
  .trim()
  .split(/(?<=[.!?।])\s+/u)
  .map((sentence) => sentence.trim())
  .filter(Boolean);

export const subtitleWordAt = (sentence: string, charIndex: number): SubtitleWord => {
  const index = Math.max(0, Math.min(sentence.length, charIndex));
  const pattern = /\S+/gu;
  let match = pattern.exec(sentence);
  while (match) {
    const start = match.index;
    const end = start + match[0].length;
    if (index >= start && index < end) {
      return { before: sentence.slice(0, start), active: match[0], after: sentence.slice(end) };
    }
    match = pattern.exec(sentence);
  }
  return { before: sentence, active: "", after: "" };
};

export const captionAtProgress = (sentences: string[], progress: number): CaptionProgress => {
  if (!sentences.length) return { sentenceIndex: -1, charIndex: 0 };
  const total = sentences.reduce((length, sentence) => length + sentence.length + 1, 0);
  let remaining = Math.min(Math.max(0, Math.floor(progress * total)), Math.max(0, total - 1));
  for (let index = 0; index < sentences.length; index += 1) {
    const length = sentences[index]?.length ?? 0;
    if (remaining <= length) return { sentenceIndex: index, charIndex: remaining };
    remaining -= length + 1;
  }
  const last = sentences.length - 1;
  return { sentenceIndex: last, charIndex: sentences[last]?.length ?? 0 };
};