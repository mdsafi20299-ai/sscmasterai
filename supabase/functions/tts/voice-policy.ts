import { z } from "npm:zod@3.25.76";
import { getVoicePersona, isVoicePersonaId } from "../_shared/voice-personas.ts";

export const TTS_LANGUAGES = ["bn-BD", "en-US"] as const;
export type TtsLanguage = (typeof TTS_LANGUAGES)[number];

const languageInstructions: Record<TtsLanguage, string> = {
  "bn-BD": "Speak in conversational Bangladeshi Bangla.",
  "en-US": "Speak naturally in English.",
};

export const speechLanguageInstruction = (language: TtsLanguage): string => languageInstructions[language];

export const VoiceRequestSchema = z.object({
  text: z.string().trim().min(1).max(4500),
  gender: z.enum(["male", "female"]).default("female"),
  lang: z.enum(TTS_LANGUAGES).default("bn-BD"),
  personaId: z.string().refine(isVoicePersonaId).optional(),
}).strict();

export const openAiVoice = (gender: "male" | "female", personaId?: string) => {
  const persona = getVoicePersona(personaId);
  return persona?.ttsVoice ?? (gender === "male" ? "onyx" : "shimmer");
};
/** Distinct Lovable AI (Gemini) voice per character, so each persona sounds different. */
export const GEMINI_PERSONA_VOICES: Record<string, string> = {
  cat: "Leda",
  prova: "Aoede",
  mera: "Achernar",
  jackson: "Puck",
  zero: "Charon",
  safi: "Fenrir",
};

export const geminiVoice = (gender: "male" | "female", personaId?: string) =>
  (personaId && GEMINI_PERSONA_VOICES[personaId]) || (gender === "male" ? "Puck" : "Kore");
