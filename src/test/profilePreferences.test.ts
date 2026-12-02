import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE_PREFERENCES, parseProfilePreferences } from "@/lib/profilePreferences";

describe("profile preferences", () => {
  it("uses safe app defaults for a new profile", () => {
    expect(parseProfilePreferences(null)).toEqual(DEFAULT_PROFILE_PREFERENCES);
    expect(DEFAULT_PROFILE_PREFERENCES.darkMode).toBe(true);
  });

  it("keeps dark as the default until a user explicitly saves light mode", () => {
    expect(parseProfilePreferences({ darkMode: false }).darkMode).toBe(true);
    expect(parseProfilePreferences({ darkMode: false, darkModeSet: true }).darkMode).toBe(false);
    expect(parseProfilePreferences({ darkMode: false, darkModeSet: true }).darkModeSet).toBe(true);
  });

  it("restores a saved language and AI response preference", () => {
    const preferences = parseProfilePreferences({ language: "en", aiMode: "fast", answerStyle: "board" });
    expect(preferences.language).toBe("en");
    expect(preferences.aiMode).toBe("fast");
    expect(preferences.answerStyle).toBe("board");
  });

  it("preserves valid Theme Studio data inside existing profile preferences", () => {
    expect(parseProfilePreferences({ themeStudio: { favorites: ["ocean"], settings: { preset: "ocean" } } }).themeStudio)
      .toEqual({ favorites: ["ocean"], settings: { preset: "ocean" } });
  });


  it("keeps AI memory disabled until the account owner enables it", () => {
    const preferences = parseProfilePreferences({ aiMemory: "Answer in Bengali" });
    expect(preferences.aiMemoryEnabled).toBe(false);
    expect(preferences.aiMemory).toBe("Answer in Bengali");
  });

  it("keeps chat history enabled by default and respects the owner's history control", () => {
    expect(parseProfilePreferences(null).chatHistoryEnabled).toBe(true);
    expect(parseProfilePreferences({ chatHistoryEnabled: false }).chatHistoryEnabled).toBe(false);
  });

  it("limits custom assistant display names and profile memory to 40 and 500 characters", () => {
    const preferences = parseProfilePreferences({ assistantName: ` ${"A".repeat(50)} `, aiMemory: "M".repeat(510) });
    expect(preferences.assistantName).toBe("A".repeat(40));
    expect(preferences.aiMemory).toBe("M".repeat(500));
  });
  it("keeps the existing 15-to-240-minute study goal range", () => {
    expect(parseProfilePreferences({ studyGoal: 15 }).studyGoal).toBe(15);
    expect(parseProfilePreferences({ studyGoal: 240 }).studyGoal).toBe(240);
    expect(parseProfilePreferences({ studyGoal: 300 }).studyGoal).toBe(240);
    expect(parseProfilePreferences({ studyGoal: 0 }).studyGoal).toBe(15);
  });
});