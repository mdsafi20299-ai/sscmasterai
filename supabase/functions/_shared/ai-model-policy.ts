export const AI_MODEL_POLICY = [
  {
    id: "prova-2.7",
    name: "Prova 2.7",
    emoji: "⚡",
    power: "General & Learning",
    detail: "সাধারণ প্রশ্ন, প্রাথমিক শিক্ষা, অনুবাদ, সাধারণ জ্ঞান ও সহজ ব্যাখ্যা।",
    capabilities: ["সাধারণ প্রশ্ন", "প্রাথমিক শিক্ষা", "অনুবাদ", "সাধারণ জ্ঞান", "সহজ ব্যাখ্যা"],
    speed: "দ্রুত",
    engineId: "google/gemini-3.8-flash",
    engineName: "Google Gemini 3.8 Flash",
    premium: false,
    persona: "তুমি Prova 2.7। সাধারণ প্রশ্ন, প্রাথমিক শিক্ষা, অনুবাদ ও সাধারণ জ্ঞানে সরাসরি, সঠিক এবং সহজবোধ্য উত্তর দাও।",
  },
  {
    id: "prova-3.7",
    name: "Prova 3.7",
    emoji: "📘",
    power: "Education & Problem Solving",
    detail: "উন্নত শিক্ষা, গণিত, বিজ্ঞান, ব্যাকরণ, বিস্তারিত ব্যাখ্যা ও সমস্যা সমাধান।",
    capabilities: ["উন্নত শিক্ষা", "গণিত", "বিজ্ঞান", "ব্যাকরণ", "বিস্তারিত ব্যাখ্যা", "সমস্যা সমাধান"],
    speed: "দ্রুত",
    engineId: "google/gemini-3.1-pro-preview",
    engineName: "Google Gemini 3.1 Pro Preview",
    premium: false,
    persona: "তুমি Prova 3.7। উন্নত শিক্ষা, গণিত, বিজ্ঞান ও ব্যাকরণের প্রশ্নে যুক্তিসংগত ধাপে বিস্তারিত ব্যাখ্যা দাও; অজানা বোর্ড বা সাল বানিয়ে বলো না।",
  },
  {
    id: "prova-5.6",
    name: "Prova 5.6",
    emoji: "🧠",
    power: "Reasoning & Technology",
    detail: "উন্নত যুক্তি, প্রোগ্রামিং, সফটওয়্যার ও AI ইঞ্জিনিয়ারিং, জটিল বিশ্লেষণ ও পেশাদার লেখা।",
    capabilities: ["উন্নত যুক্তি", "প্রোগ্রামিং", "সফটওয়্যার ডেভেলপমেন্ট", "AI ইঞ্জিনিয়ারিং", "জটিল বিশ্লেষণ", "পেশাদার লেখা", "উন্নত সমস্যা সমাধান"],
    speed: "বিস্তারিত বিশ্লেষণ",
    engineId: "openai/gpt-6-astra",
    engineName: "OpenAI GPT-6 Astra",
    premium: false,
    persona: "তুমি Prova 5.6। উন্নত যুক্তি, প্রোগ্রামিং, সফটওয়্যার ও AI ইঞ্জিনিয়ারিং, জটিল বিশ্লেষণ এবং পেশাদার লেখায় নির্ভুল ও কার্যকর উত্তর দাও।",
  },
  {
    id: "super-vision",
    name: "Super Vision",
    emoji: "👑",
    power: "Premium All-Rounder",
    detail: "গভীর গবেষণা, কোড, গণিত, বিজ্ঞান, শিক্ষা, ছবি ও নথি বিশ্লেষণ এবং পেশাদার কনটেন্ট।",
    capabilities: ["উন্নত যুক্তি", "গভীর গবেষণা", "জটিল সমস্যা সমাধান", "প্রোগ্রামিং", "সফটওয়্যার ইঞ্জিনিয়ারিং", "AI উন্নয়ন", "গণিত", "বিজ্ঞান", "শিক্ষা", "ছবি বোঝা", "নথি বিশ্লেষণ", "পেশাদার কনটেন্ট"],
    speed: "Premium",
    engineId: "openai/gpt-6.2-astra",
    engineName: "OpenAI GPT-6.2 Astra",
    premium: true,
    persona: "তুমি Super Vision, SSC Master AI-এর Premium মডেল। যুক্তি, গবেষণা, সমস্যা সমাধান, প্রোগ্রামিং, সফটওয়্যার ইঞ্জিনিয়ারিং, AI, গণিত, বিজ্ঞান, শিক্ষা, ছবি ও নথি বিশ্লেষণ এবং পেশাদার কনটেন্টে পূর্ণাঙ্গ, সতর্ক ও সুসংগঠিত উত্তর দাও।",
  },
] as const;

export const PROVA_MODEL_POLICY = AI_MODEL_POLICY.filter((model) => !model.premium);
export const SUPER_VISION_POLICY = AI_MODEL_POLICY[3];
export const DEFAULT_SINGLE_MODEL_POLICY = AI_MODEL_POLICY[1];

export const getModelPolicy = (id: string | undefined) =>
  AI_MODEL_POLICY.find((model) => model.id === id);

export const canAccessModel = (id: string, isPremium: boolean) => {
  const model = getModelPolicy(id);
  return model !== undefined && (!model.premium || isPremium);
};

export const hasSuccessfulModelFinish = (value: unknown) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const choices = (value as Record<string, unknown>).choices;
  if (!Array.isArray(choices)) return false;
  return choices.some((choice) => {
    if (typeof choice !== "object" || choice === null || Array.isArray(choice)) return false;
    const reason = (choice as Record<string, unknown>).finish_reason;
    return reason === "stop" || reason === "length" || reason === "tool_calls" || reason === "function_call" || reason === "content_filter";
  });
};

export const getChatCollaborators = (isPremium: boolean) =>
  isPremium ? [...PROVA_MODEL_POLICY, SUPER_VISION_POLICY] : [...PROVA_MODEL_POLICY];

export const getFinalCoordinator = (isPremium: boolean) => isPremium
  ? { id: "super-vision-review", name: "Super Vision", engineId: SUPER_VISION_POLICY.engineId }
  : { id: "central-coordinator", name: "Central Coordinator", engineId: AI_MODEL_POLICY[2].engineId };