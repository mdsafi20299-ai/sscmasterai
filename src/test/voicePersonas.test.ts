import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_PERSONA_ID,
  VOICE_PERSONA_CARDS,
  getVoicePersona,
  getVoicePersonaGreeting,
  loadSelectedVoicePersonaId,
  saveSelectedVoicePersonaId,
} from "@/data/voicePersonas";

describe("first voice persona label", () => { it("is Cat", () => expect(getVoicePersona("surovi")?.name).toBe("Cat")); });

describe("SSC Master AI voice characters", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the requested names and gender groups in order", () => {
    expect(VOICE_PERSONA_CARDS.map(({ name }) => name)).toEqual([
      "Surovi", "Prova", "Mera", "Jackson", "Zero",
    ]);
    expect(VOICE_PERSONA_CARDS[0].id).toBe("surovi");
    expect(VOICE_PERSONA_CARDS[0].description).toContain("সবচেয়ে বেশি কিউট");
    expect(VOICE_PERSONA_CARDS.slice(0, 3).map(({ gender }) => gender)).toEqual([
      "female", "female", "female",
    ]);
    expect(VOICE_PERSONA_CARDS.slice(3).map(({ gender }) => gender)).toEqual([
      "male", "male",
    ]);
  });

  it("maps each character to its own supplied orb image", () => {
    expect(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl.slice(imageUrl.lastIndexOf("/") + 1))).toEqual([
      "voice_persona_surovi_refined.png",
      "voice_persona_prova_refined.png",
      "voice_persona_mera_refined.png",
      "voice_persona_jackson_refined.png",
      "voice_persona_zero_refined.png",
    ]);
    expect(new Set(VOICE_PERSONA_CARDS.map(({ imageUrl }) => imageUrl)).size).toBe(5);
  });

  it("assigns five distinct provider voices and keeps Surovi especially cute", () => {
    expect(new Set(VOICE_PERSONA_CARDS.map(({ ttsVoice }) => ttsVoice)).size).toBe(5);
    expect(getVoicePersona("surovi")?.responseStyle).toContain("especially cute");
    expect(getVoicePersona("surovi")?.pitch).toBeGreaterThan(getVoicePersona("prova")?.pitch ?? 0);
  });

  it("gives each character a distinct bilingual speaking personality", () => {
    expect(getVoicePersona("surovi")?.responseStyle).toContain("especially cute");
    expect(getVoicePersona("surovi")?.ttsStyle).toContain("cutest");
    expect(getVoicePersona("prova")?.responseStyle).toContain("mildly cute");
    expect(getVoicePersona("mera")?.responseStyle).toContain("mildly cute");
    expect(getVoicePersona("jackson")?.responseStyle).toContain("breezy, playful rhythm");
    expect(getVoicePersona("zero")?.responseStyle).toContain("playfully lively");
    for (const id of ["surovi", "prova", "mera", "jackson", "zero"] as const) {
      expect(getVoicePersona(id)?.responseStyle).toContain("Bengali");
      expect(getVoicePersona(id)?.responseStyle).toContain("English");
    }
  });

  it("provides a personalized greeting in Bangla or English", () => {
    expect(getVoicePersonaGreeting("surovi", "bn-BD")).toBe("Hey! I am Surovi. তোমার AI বন্ধু! বলো, আজ কী নিয়ে কথা বলবে? আমি কিন্তু তোমার সব প্রশ্নের উত্তর দিতে প্রস্তুত!");
    expect(getVoicePersonaGreeting("surovi", "en-US")).toContain("Hey! I am Surovi.");
    expect(getVoicePersonaGreeting("prova", "bn-BD")).toBe("Hey! I am Prova. তোমার পড়াশোনা, নতুন কিছু শেখা কিংবা যেকোনো প্রশ্নে আমি তোমাকে সাহায্য করব!");
    expect(getVoicePersonaGreeting("mera", "bn-BD")).toBe("Hey! I am Mera. চলো শান্তভাবে কথা বলি। তোমার যেকোনো প্রশ্নের উত্তর খুঁজে বের করি!");
    expect(getVoicePersonaGreeting("jackson", "bn-BD")).toBe("Hey! I am Jackson. Ready? চলো আজ নতুন কিছু শিখি এবং দারুণ কিছু তৈরি করি!");
    expect(getVoicePersonaGreeting("zero", "bn-BD")).toBe("Hey! I am Zero. তোমার প্রশ্ন দাও, আমি বিশ্লেষণ করে সহজভাবে বুঝিয়ে দিচ্ছি!");
    expect(getVoicePersonaGreeting("surovi", "bn-BD")).toContain("Surovi");
    expect(getVoicePersonaGreeting("surovi", "en-US")).toContain("Surovi");
  });

  it("gives each of the five characters its own greeting and voice", () => {
    const ids = ["surovi", "prova", "mera", "jackson", "zero"] as const;
    expect(new Set(ids.map((id) => getVoicePersonaGreeting(id, "bn-BD"))).size).toBe(5);
    expect(new Set(ids.map((id) => getVoicePersona(id)?.ttsVoice)).size).toBe(5);
  });

  it("stores the selected character separately for each account", () => {
    expect(loadSelectedVoicePersonaId("account-a")).toBe(DEFAULT_VOICE_PERSONA_ID);
    saveSelectedVoicePersonaId("account-a", "prova");
    saveSelectedVoicePersonaId("account-b", "jackson");
    expect(loadSelectedVoicePersonaId("account-a")).toBe("prova");
    expect(loadSelectedVoicePersonaId("account-b")).toBe("jackson");
  });
});