import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_PERSONA_ID,
  VOICE_PERSONA_CARDS,
  getVoicePersona,
  getVoicePersonaGreeting,
  getVoicePersonaPlaybackRate,
  loadSelectedVoicePersonaId,
  saveSelectedVoicePersonaId,
} from "@/data/voicePersonas";

describe("SSC Master AI five voice personalities", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the five requested personas in the requested order with gender labels", () => {
    expect(DEFAULT_VOICE_PERSONA_ID).toBe("cat");
    expect(VOICE_PERSONA_CARDS.map(({ name }) => name)).toEqual(["Cat", "Prova", "Mera", "Jackson", "Zero"]);
    expect(VOICE_PERSONA_CARDS.map(({ id }) => id)).toEqual(["cat", "prova", "mera", "jackson", "zero"]);
    expect(VOICE_PERSONA_CARDS.map(({ gender }) => gender)).toEqual(["female", "female", "female", "male", "male"]);
  });

  it("assigns five unique provider voice IDs and individual speech profiles", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ ttsVoice }) => ttsVoice)).size).toBe(5);
    expect(new Set(VOICE_PERSONA_CARDS.map(({ elevenLabsVoiceId }) => elevenLabsVoiceId)).size).toBe(5);
    expect(VOICE_PERSONA_CARDS.every(({ elevenLabsVoiceId }) => Boolean(elevenLabsVoiceId))).toBe(true);
    expect(VOICE_PERSONA_CARDS.every(({ speed, energy, expression, formality }) =>
      speed > 0 && energy >= 0 && expression >= 0 && formality >= 0)).toBe(true);
    expect(getVoicePersona("cat")?.responseStyle).toContain("Bangladeshi Bengali");
    expect(getVoicePersona("prova")?.responseStyle).toContain("teacher-like");
    expect(getVoicePersona("mera")?.responseStyle).toContain("calm");
    expect(getVoicePersona("jackson")?.responseStyle).toContain("energetic");
    expect(getVoicePersona("jackson")?.responseStyle).toContain("Speak as Jackson:");
    expect(getVoicePersona("jackson")?.responseStyle).not.toContain("Alex");
    expect(getVoicePersona("zero")?.responseStyle).toContain("analytical");
  });

  it("applies each character's own speaking pace without double-applying ElevenLabs speed", () => {
    expect(getVoicePersonaPlaybackRate(1, "cat")).toBeCloseTo(0.95);
    expect(getVoicePersonaPlaybackRate(1, "mera")).toBeCloseTo(0.9);
    expect(getVoicePersonaPlaybackRate(1, "jackson")).toBeCloseTo(1.1);
    expect(getVoicePersonaPlaybackRate(1.5, "jackson", true)).toBe(1.5);
  });

  it("maps each persona to a distinct orb image", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl)).size).toBe(5);
    expect(VOICE_PERSONA_CARDS.find(({ id }) => id === "jackson")?.imageUrl).toContain("voice_persona_jackson_refined.png");
  });

  it("provides personalized Bangla and English greetings for every persona", () => {
    for (const persona of VOICE_PERSONA_CARDS) {
      expect(getVoicePersonaGreeting(persona.id, "bn-BD")).toBe(persona.greeting.bn);
      expect(getVoicePersonaGreeting(persona.id, "en-US")).toBe(persona.greeting.en);
    }
    expect(getVoicePersonaGreeting("cat", "bn-BD")).toContain("আমি Cat");
    expect(getVoicePersonaGreeting("jackson", "en-US")).toContain("Jackson");
  });

  it("migrates older Surovi, Jackson and Safi identifiers into the current set", () => {
    localStorage.setItem("ssc-chat-voice-persona-v1:guest", "surovi");
    expect(loadSelectedVoicePersonaId(null)).toBe("cat");
    localStorage.setItem("ssc-chat-voice-persona-v1:guest", "alex");
    expect(loadSelectedVoicePersonaId(null)).toBe("jackson");
    localStorage.setItem("ssc-chat-voice-persona-v1:guest", "jackson");
    expect(loadSelectedVoicePersonaId(null)).toBe("jackson");
    localStorage.setItem("ssc-chat-voice-persona-v1:guest", "safi");
    expect(loadSelectedVoicePersonaId(null)).toBe("zero");
  });

  it("stores the selected persona separately for each account", () => {
    expect(loadSelectedVoicePersonaId("account-a")).toBe("cat");
    saveSelectedVoicePersonaId("account-a", "prova");
    saveSelectedVoicePersonaId("account-b", "zero");
    expect(loadSelectedVoicePersonaId("account-a")).toBe("prova");
    expect(loadSelectedVoicePersonaId("account-b")).toBe("zero");
  });
});
