import jacksonOrb from "@/assets/voice_persona_jackson_refined.png.asset.json";
import meraOrb from "@/assets/voice_persona_mera_refined.png.asset.json";
import provaOrb from "@/assets/voice_persona_prova_refined.png.asset.json";
import catOrb from "@/assets/voice_persona_surovi_refined.png.asset.json";
import safiOrb from "@/assets/voice_persona_safi_refined.png.asset.json";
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
  safi: safiOrb.url,
};

export const VOICE_PERSONA_CARDS = VOICE_PERSONA_POLICIES.map((persona) => ({
  ...persona,
  imageUrl: personaImages[persona.id],
}));

export const getVoicePersonaCard = (id: VoicePersonaId) =>
  VOICE_PERSONA_CARDS.find((persona) => persona.id === id);

const preferenceKey = (userId: string | null) => `ssc-chat-voice-persona-v1:${userId ?? "guest"}`;

export const loadSelectedVoicePersonaId = (userId: string | null): VoicePersonaId => {
  if (typeof window === "undefined") return DEFAULT_VOICE_PERSONA_ID;
  try {
    const saved = window.localStorage.getItem(preferenceKey(userId));
    // Migrate the previous internal Surovi identifier to the new Cat identifier.
    if (saved === "surovi") {
      window.localStorage.setItem(preferenceKey(userId), "cat");
      return "cat";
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
