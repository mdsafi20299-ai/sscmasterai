import jacksonOrb from "@/assets/voice_persona_jackson_refined.png.asset.json";
import meraOrb from "@/assets/voice_persona_mera_refined.png.asset.json";
import provaOrb from "@/assets/voice_persona_prova_refined.png.asset.json";
import catOrb from "@/assets/voice_persona_surovi_refined.png.asset.json";
import zeroOrb from "@/assets/voice_persona_zero_refined.png.asset.json";
import {
  DEFAULT_VOICE_PERSONA_ID,
  VOICE_PERSONAS as VOICE_PERSONA_POLICIES,
  getVoicePersona,
  getVoicePersonaGreeting,
  isVoicePersonaId,
  type VoicePersonaId,
} from "../../supabase/functions/_shared/voice-personas";

export {
  DEFAULT_VOICE_PERSONA_ID,
  getVoicePersona,
  getVoicePersonaGreeting,
  isVoicePersonaId,
  type VoicePersona,
  type VoicePersonaId,
} from "../../supabase/functions/_shared/voice-personas";

const personaImages: Record<VoicePersonaId, string> = {
  cat: catOrb.url,
  prova: provaOrb.url,
  mera: meraOrb.url,
  jackson: jacksonOrb.url,
  zero: zeroOrb.url,
};

export const VOICE_PERSONA_CARDS = VOICE_PERSONA_POLICIES.map((persona) => ({
  ...persona,
  imageUrl: personaImages[persona.id],
}));

export const getVoicePersonaCard = (id: VoicePersonaId) =>
  VOICE_PERSONA_CARDS.find((persona) => persona.id === id);

export const getVoicePersonaPlaybackRate = (
  userRate: number,
  personaId: VoicePersonaId | undefined,
  personaPaceAlreadyApplied = false,
): number => {
  const personaRate = personaPaceAlreadyApplied ? 1 : getVoicePersona(personaId)?.speed ?? 1;
  return Math.min(2.5, Math.max(0.5, userRate * personaRate));
};

const preferenceKey = (userId: string | null) => `ssc-chat-voice-persona-v1:${userId ?? "guest"}`;

export const loadSelectedVoicePersonaId = (userId: string | null): VoicePersonaId => {
  if (typeof window === "undefined") return DEFAULT_VOICE_PERSONA_ID;
  try {
    const saved = window.localStorage.getItem(preferenceKey(userId));
    // Migrate older internal identifiers to the current five-persona set.
    if (saved === "surovi") {
      window.localStorage.setItem(preferenceKey(userId), "cat");
      return "cat";
    }
    if (saved === "alex") {
      window.localStorage.setItem(preferenceKey(userId), "jackson");
      return "jackson";
    }
    if (saved === "safi") {
      window.localStorage.setItem(preferenceKey(userId), "zero");
      return "zero";
    }
    return isVoicePersonaId(saved) ? saved : DEFAULT_VOICE_PERSONA_ID;
  } catch {
    return DEFAULT_VOICE_PERSONA_ID;
  }
};

export const saveSelectedVoicePersonaId = (userId: string | null, id: VoicePersonaId) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(preferenceKey(userId), id);
  } catch {
    // Keep the current selection in memory when browser storage is unavailable.
  }
};
