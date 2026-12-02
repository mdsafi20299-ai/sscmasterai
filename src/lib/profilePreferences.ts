export type ProfileJson = string | number | boolean | null | ProfileJson[] | { [key: string]: ProfileJson | undefined };

export type ProfilePreferences = {
  language: "bn" | "en";
  darkMode: boolean;
  darkModeSet: boolean;
  aiMode: "fast" | "smart" | "advanced";
  answerStyle: "short" | "detailed" | "board";
  fontSize: "mini" | "sm" | "md" | "lg";
  notifications: boolean;
  sound: boolean;
  studyGoal: number;
  appLock: boolean;
  offlineMode: boolean;
  themeStudio: ProfileJson | null;
  uiCustomization: ProfileJson | null;
  memoryProfile: ProfileJson | null;
  assistantName: string;
  aiMemoryEnabled: boolean;
  aiMemory: string;
  chatHistoryEnabled: boolean;
};

export const DEFAULT_PROFILE_PREFERENCES: ProfilePreferences = {
  language: "bn",
  darkMode: true,
  darkModeSet: false,
  aiMode: "smart",
  answerStyle: "detailed",
  fontSize: "md",
  notifications: true,
  sound: true,
  studyGoal: 60,
  appLock: false,
  offlineMode: false,
  themeStudio: null,
  uiCustomization: null,
  memoryProfile: null,
  assistantName: "SSC Master AI",
  aiMemoryEnabled: false,
  aiMemory: "",
  chatHistoryEnabled: true,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isJsonValue = (value: unknown): value is ProfileJson => {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isJsonValue);
  if (isRecord(value)) return Object.values(value).every(isJsonValue);
  return false;
};

export const parseProfilePreferences = (value: unknown): ProfilePreferences => {
  const saved = isRecord(value) ? value : {};
  const studyGoal = typeof saved.studyGoal === "number" && Number.isFinite(saved.studyGoal)
    ? Math.min(240, Math.max(15, Math.round(saved.studyGoal / 15) * 15))
    : DEFAULT_PROFILE_PREFERENCES.studyGoal;

  return {
    language: saved.language === "en" ? "en" : "bn",
    darkMode: saved.darkModeSet === true ? saved.darkMode === true : true,
    darkModeSet: saved.darkModeSet === true,
    aiMode: saved.aiMode === "fast" || saved.aiMode === "advanced" ? saved.aiMode : "smart",
    answerStyle: saved.answerStyle === "short" || saved.answerStyle === "board" ? saved.answerStyle : "detailed",
    fontSize: saved.fontSize === "mini" || saved.fontSize === "sm" || saved.fontSize === "lg" ? saved.fontSize : "md",
    notifications: saved.notifications !== false,
    sound: saved.sound !== false,
    studyGoal,
    appLock: saved.appLock === true,
    offlineMode: saved.offlineMode === true,
    themeStudio: isRecord(saved.themeStudio) && isJsonValue(saved.themeStudio) ? saved.themeStudio : null,
    uiCustomization: isRecord(saved.uiCustomization) && isJsonValue(saved.uiCustomization) ? saved.uiCustomization : null,
    memoryProfile: isRecord(saved.memoryProfile) && isJsonValue(saved.memoryProfile) ? saved.memoryProfile : null,
    assistantName: typeof saved.assistantName === "string" && saved.assistantName.trim()
      ? saved.assistantName.trim().slice(0, 40)
      : DEFAULT_PROFILE_PREFERENCES.assistantName,
    aiMemoryEnabled: saved.aiMemoryEnabled === true,
    aiMemory: typeof saved.aiMemory === "string" ? saved.aiMemory.slice(0, 500) : "",
    chatHistoryEnabled: saved.chatHistoryEnabled !== false,
  };
};