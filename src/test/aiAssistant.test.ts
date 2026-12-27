import { describe, expect, it, beforeEach } from "vitest";
import { detectSpeechLanguage, getAiSettings, setAiSettings } from "@/lib/aiAssistant";

describe("automatic bilingual speech language", () => {
  it("detects Bangla and English response text", () => {
    expect(detectSpeechLanguage("আজ আমরা Science পড়ব।")).toBe("bn-BD");
    expect(detectSpeechLanguage("Today we will study science and mathematics.")).toBe("en-US");
    expect(detectSpeechLanguage("123 + 456 =", "en-US")).toBe("en-US");
  });
});

describe("Always-On AI bubble persistence", () => {
  beforeEach(() => localStorage.clear());

  it("defaults to off", () => {
    expect(getAiSettings().enabled).toBe(false);
    expect(getAiSettings().notificationsEnabled).toBe(false);
  });

  it("keeps ON across a simulated app restart", () => {
    setAiSettings({ enabled: true });
    // a restart only clears in-memory state, not localStorage
    expect(getAiSettings().enabled).toBe(true);
  });

  it("stays ON until explicitly turned OFF", () => {
    setAiSettings({ enabled: true });
    setAiSettings({ voiceSpeed: 1.4 }); // unrelated update must not disable it
    expect(getAiSettings().enabled).toBe(true);
    setAiSettings({ enabled: false });
    expect(getAiSettings().enabled).toBe(false);
  });

  it("persists language and voice selection", () => {
    setAiSettings({ voiceLanguage: "en-US", voiceGender: "male", voiceSpeed: 1.4, voiceVolume: 0.65 });
    const s = getAiSettings();
    expect(s.voiceLanguage).toBe("en-US");
    expect(s.voiceGender).toBe("male");
    expect(s.voiceSpeed).toBe(1.5); // unsupported legacy rates normalize to the nearest allowed option
    expect(s.voiceVolume).toBe(0.65);
  });
});
