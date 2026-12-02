export type AssistantExpression = "cute" | "angry" | "sad" | "happy" | "surprised" | "thinking" | "listening" | "speaking";

export function questionExpression(question: string): AssistantExpression {
  if (/(রাগ|angry|anger|রেগে)/i.test(question)) return "angry";
  if (/(দুঃখ|মন খারাপ|sad|কষ্ট)/i.test(question)) return "sad";
  if (/(অবাক|surpris|wow|ওয়াও)/i.test(question)) return "surprised";
  if (/(খুশি|happy|হাসি|জোক|joke|আনন্দ)/i.test(question)) return "happy";
  return "cute";
}

export function shouldRestartListening(sessionActive: boolean, busy: boolean): boolean {
  return sessionActive && !busy;
}

export function selectDeviceVoice<T extends { name: string; lang: string }>(voices: T[], language: string, gender: "male" | "female"): T | undefined {
  const candidates = voices.filter((voice) => voice.lang.toLowerCase().startsWith(language.split("-")[0].toLowerCase()));
  const genderNames = gender === "female" ? /female|woman|sara|shimmer|zira|heera|swara|nabanita/i : /\bmale\b|man\b|david|george|ravi|bhashkar|pradeep/i;
  // Unknown gender is not silently presented as the selected voice.
  return candidates.find((voice) => genderNames.test(voice.name));
}