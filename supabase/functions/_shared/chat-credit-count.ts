/// <reference lib="es2022.intl" />

const hiddenFormattingCharacters = /[\u00AD\u200B\u2060-\u206F\uFEFF]/gu;

export const countVisibleCharacters = (text: string): number => {
  const visibleText = text.replace(hiddenFormattingCharacters, "");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  return Array.from(segmenter.segment(visibleText)).length;
};