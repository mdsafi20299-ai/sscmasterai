export type AiUpdateScope = "personal" | "application";
export type PersonalSettingKey = "profile_name" | "language" | "chat_history_enabled" | "ai_memory_enabled";

export type AiUpdateDraft = {
  scope: AiUpdateScope;
  updateName: string;
  targetFeature: string;
  currentConfiguration: string;
  requestedChanges: string;
  description: string;
  expectedResult: string;
  additionalInstructions: string;
  personalSettingKey: PersonalSettingKey | "";
  personalSettingValue: string;
};

const PERSONAL_SETTING_LABELS: Record<PersonalSettingKey, string> = {
  profile_name: "Profile name",
  language: "Language preference",
  chat_history_enabled: "Chat History preference",
  ai_memory_enabled: "AI Memory preference",
};

export const isAppUpdateRequest = (message: string) =>
  /(?:\b(?:change|update|upgrade|add|create|modify|remove|set)\b.{0,70}\b(?:app|feature|profile|settings?|assistant|language|history|memory|screen|design)\b|(?:অ্যাপ|ফিচার|প্রোফাইল|সেটিংস|ভাষা|হিস্ট্রি|মেমোরি|স্ক্রিন).{0,70}(?:বদলাও|পরিবর্তন|আপডেট|যোগ করো|বানাও|সেট করো|মুছে দাও))/iu.test(message);

const personalKeyFor = (message: string): PersonalSettingKey | "" => {
  if (/(?:profile\s*name|my name|নাম|প্রোফাইল নাম)/iu.test(message)) return "profile_name";
  if (/(?:language|ভাষা)/iu.test(message)) return "language";
  if (/(?:chat\s*history|history setting|চ্যাট হিস্ট্রি|হিস্ট্রি সেটিং)/iu.test(message)) return "chat_history_enabled";
  if (/(?:ai\s*memory|memory setting|মেমোরি সেটিং)/iu.test(message)) return "ai_memory_enabled";
  return "";
};

const valueFor = (message: string, key: PersonalSettingKey | "") => {
  if (key === "language") return /(?:english|ইংরেজি)/iu.test(message) ? "en" : /(?:বাংলা|bangla|bengali)/iu.test(message) ? "bn" : "";
  if (key === "chat_history_enabled" || key === "ai_memory_enabled") {
    if (/(?:off|disable|turn off|বন্ধ|বন্ধ করো|নিষ্ক্রিয়)/iu.test(message)) return "false";
    if (/(?:on|enable|turn on|চালু|সক্রিয়)/iu.test(message)) return "true";
  }
  if (key === "profile_name") {
    const match = message.match(/(?:to|as|হিসেবে|নাম হবে|নাম রাখো)\s*["'“”]?([^"'“”]{1,80})/iu);
    return match?.[1]?.trim().replace(/[.!?]+$/u, "") ?? "";
  }
  return "";
};

export const buildAiUpdateDraft = (message: string): AiUpdateDraft | null => {
  const request = message.trim().slice(0, 4000);
  if (!request || !isAppUpdateRequest(request)) return null;
  const settingKey = personalKeyFor(request);
  const isPersonal = Boolean(settingKey);
  const settingLabel = settingKey ? PERSONAL_SETTING_LABELS[settingKey] : "";
  const title = request.replace(/\s+/gu, " ").slice(0, 120);
  return {
    scope: isPersonal ? "personal" : "application",
    updateName: title,
    targetFeature: settingLabel || "অ্যাপের পরিবর্তনের অনুরোধ",
    currentConfiguration: "এখনো যাচাই করা হয়নি",
    requestedChanges: request,
    description: request,
    expectedResult: "ব্যবহারকারীর বর্ণনা অনুযায়ী পরিবর্তনটি কাজ করবে।",
    additionalInstructions: "",
    personalSettingKey: settingKey,
    personalSettingValue: valueFor(request, settingKey),
  };
};

export const isPersonalUpdateReady = (draft: AiUpdateDraft) => {
  if (draft.scope !== "personal" || !draft.personalSettingKey || !draft.personalSettingValue.trim()) return false;
  if (draft.personalSettingKey === "language") return ["bn", "en"].includes(draft.personalSettingValue);
  if (draft.personalSettingKey === "chat_history_enabled" || draft.personalSettingKey === "ai_memory_enabled") return ["true", "false"].includes(draft.personalSettingValue);
  return draft.personalSettingKey === "profile_name" && draft.personalSettingValue.trim().length <= 80;
};