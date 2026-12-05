import { z } from "npm:zod@3.25.76";
import { getVoicePersona, isVoicePersonaId } from "../_shared/voice-personas.ts";

export const VoiceRequestSchema = z.object({
  text: z.string().trim().min(1).max(4500),
  gender: z.enum(["male", "female"]).default("female"),
  lang: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/).default("bn-BD"),
  personaId: z.string().refine(isVoicePersonaId).optional(),
}).strict();

export const openAiVoice = (gender: "male" | "female", personaId?: string) => {
  const persona = getVoicePersona(personaId);
  return persona?.ttsVoice ?? (gender === "male" ? "onyx" : "shimmer");
};
/** Distinct Lovable AI (Gemini) voice per character, so each persona sounds different. */
export const GEMINI_PERSONA_VOICES: Record<string, string> = {
  surovi: "Leda",
  prova: "Aoede",
  mera: "Achernar",
  jackson: "Puck",
  zero: "Charon",
  safi: "Orus",
};

export const geminiVoice = (gender: "male" | "female", personaId?: string) =>
  (personaId && GEMINI_PERSONA_VOICES[personaId]) || (gender === "male" ? "Puck" : "Kore");
