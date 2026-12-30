import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_PERSONA_ID,
  VOICE_PERSONA_CARDS,
  getVoicePersona,
  getVoicePersonaGreeting,
  loadSelectedVoicePersonaId,
  saveSelectedVoicePersonaId,
} from "@/data/voicePersonas";

describe("SSC Master AI six voice personalities", () => {
  beforeEach(() => localStorage.clear());

  it("replaces Surovi with Cat and keeps all six personas in the requested order", () => {
    expect(DEFAULT_VOICE_PERSONA_ID).toBe("cat");
    expect(VOICE_PERSONA_CARDS.map(({ name }) => name)).toEqual([
      "Cat", "Prova", "Mera", "Jackson", "Zero", "Safi",
    ]);
    expect(VOICE_PERSONA_CARDS.map(({ id }) => id)).toEqual([
      "cat", "prova", "mera", "jackson", "zero", "safi",
    ]);
    expect(VOICE_PERSONA_CARDS.slice(0, 3).map(({ gender }) => gender)).toEqual([
      "female", "female", "female",
    ]);
    expect(VOICE_PERSONA_CARDS.slice(3).map(({ gender }) => gender)).toEqual([
      "male", "male", "male",
    ]);
  });

  it("assigns six unique real provider voice IDs and individual speech profiles", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ ttsVoice }) => ttsVoice)).size).toBe(6);
    expect(new Set(VOICE_PERSONA_CARDS.map(({ elevenLabsVoiceId }) => elevenLabsVoiceId)).size).toBe(6);
    expect(VOICE_PERSONA_CARDS.every(({ elevenLabsVoiceId }) => Boolean(elevenLabsVoiceId))).toBe(true);
    expect(VOICE_PERSONA_CARDS.every(({ speed, energy, expression, formality }) =>
      speed > 0 && energy >= 0 && expression >= 0 && formality >= 0)).toBe(true);
    expect(getVoicePersona("cat")?.responseStyle).toContain("Bangladeshi Bengali");
    expect(getVoicePersona("prova")?.responseStyle).toContain("teacher-like");
    expect(getVoicePersona("mera")?.responseStyle).toContain("calm");
    expect(getVoicePersona("jackson")?.responseStyle).toContain("energetic");
    expect(getVoicePersona("zero")?.responseStyle).toContain("analytical");
    expect(getVoicePersona("safi")?.responseStyle).toContain("leadership-oriented");
  });

  it("maps each character to a distinct supplied orb image", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl)).size).toBe(6);
    expect(VOICE_PERSONA_CARDS.find(({ id }) => id === "safi")?.imageUrl).toContain("voice_persona_safi_refined.png");
  });

  it("provides personalized Bangla and English greetings for every persona", () => {
    for (const persona of VOICE_PERSONA_CARDS) {
      expect(getVoicePersonaGreeting(persona.id, "bn-BD")).toBe(persona.greeting.bn);
      expect(getVoicePersonaGreeting(persona.id, "en-US")).toBe(persona.greeting.en);
    }
    expect(getVoicePersonaGreeting("cat", "bn-BD")).toContain("আমি Cat");
    expect(getVoicePersonaGreeting("safi", "en-US")).toContain("Safi");
  });

  it("migrates the previous Surovi identifier to Cat", () => {
    localStorage.setItem("ssc-chat-voice-persona-v1:guest", "surovi");
    expect(loadSelectedVoicePersonaId(null)).toBe("cat");
    expect(localStorage.getItem("ssc-chat-voice-persona-v1:guest")).toBe("cat");
  });

  it("stores the selected persona separately for each account", () => {
    expect(loadSelectedVoicePersonaId("account-a")).toBe("cat");
    saveSelectedVoicePersonaId("account-a", "prova");
    saveSelectedVoicePersonaId("account-b", "safi");
    expect(loadSelectedVoicePersonaId("account-a")).toBe("prova");
    expect(loadSelectedVoicePersonaId("account-b")).toBe("safi");
  });
});
