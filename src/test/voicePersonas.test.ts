import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_PERSONA_ID,
  VOICE_PERSONA_CARDS,
  getVoicePersona,
  getVoicePersonaGreeting,
  loadSelectedVoicePersonaId,
  saveSelectedVoicePersonaId,
} from "@/data/voicePersonas";

describe("SSC Master AI voice characters", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the requested names and gender groups in order", () => {
    expect(VOICE_PERSONA_CARDS.map(({ name }) => name)).toEqual([
      "Surovi", "Prova", "Mera", "Jackson", "Zero", "Safi",
    ]);
    expect(VOICE_PERSONA_CARDS.slice(0, 3).map(({ gender }) => gender)).toEqual([
      "female", "female", "female",
    ]);
    expect(VOICE_PERSONA_CARDS.slice(3).map(({ gender }) => gender)).toEqual([
      "male", "male", "male",
    ]);
  });

  it("maps each character to its own supplied orb image", () => {
    expect(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl.slice(imageUrl.lastIndexOf("/") + 1))).toEqual([
      "voice_persona_surovi_refined.png",
      "voice_persona_prova_refined.png",
      "voice_persona_mera_refined.png",
      "voice_persona_jackson_refined.png",
      "voice_persona_zero_refined.png",
      "voice_persona_safi_refined.png",
    ]);
    expect(new Set(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl)).size).toBe(6);
  });

  it("assigns six distinct provider voices and keeps Surovi especially cute", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ ttsVoice }) => ttsVoice)).size).toBe(6);
    expect(getVoicePersona("surovi")?.responseStyle).toContain("especially cute");
    expect(getVoicePersona("surovi")?.pitch).toBeGreaterThan(getVoicePersona("prova")?.pitch ?? 0);
  });

  it("provides a personalized greeting in Bangla or English", () => {
    expect(getVoicePersonaGreeting("surovi", "en-US")).toContain("Hey, I am Surovi");
    expect(getVoicePersonaGreeting("prova", "bn-BD")).toContain("আমি Prova");
  });

  it("stores the selected character separately for each account", () => {
    expect(loadSelectedVoicePersonaId("account-a")).toBe(DEFAULT_VOICE_PERSONA_ID);
    saveSelectedVoicePersonaId("account-a", "prova");
    saveSelectedVoicePersonaId("account-b", "jackson");
    expect(loadSelectedVoicePersonaId("account-a")).toBe("prova");
    expect(loadSelectedVoicePersonaId("account-b")).toBe("jackson");
  });
});