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
  // Prefer a matching gender label, but do not go silent when the device uses
  // vendor-specific voice names that do not contain a gender keyword.
  return candidates.find((voice) => genderNames.test(voice.name)) ?? candidates[0] ?? voices[0];
}
/** Talking mouth: opens quickly toward the live speech level and closes a little slower. */
export function nextMouthOpening(current: number, level: number): number {
  const target = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  const rate = target > current ? 0.55 : 0.2;
  return current + (target - current) * rate;
}
