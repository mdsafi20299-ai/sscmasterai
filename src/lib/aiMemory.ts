export const AI_MEMORY_CATEGORIES = [
  "profile", "conversation", "project", "learning", "preferences", "instructions", "activity", "tasks", "decisions",
] as const;

export type AiMemoryCategory = (typeof AI_MEMORY_CATEGORIES)[number];
export type AiMemoryEntry = {
  id: string;
  category: AiMemoryCategory;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export const AI_MEMORY_CATEGORY_LABELS: Record<AiMemoryCategory, string> = {
  profile: "Profile",
  conversation: "Conversation",
  project: "Project",
  learning: "Learning",
  preferences: "Preferences",
  instructions: "Instructions",
  activity: "Recent activity",
  tasks: "Ongoing tasks",
  decisions: "Decisions",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseAiMemories = (value: unknown): AiMemoryEntry[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): AiMemoryEntry[] => {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.content !== "string") return [];
    if (!AI_MEMORY_CATEGORIES.includes(item.category as AiMemoryCategory)) return [];
    const content = item.content.trim().slice(0, 500);
    if (!content || containsSensitiveMemory(content)) return [];
    const now = new Date().toISOString();
    return [{
      id: item.id.slice(0, 80),
      category: item.category as AiMemoryCategory,
      content,
      createdAt: typeof item.createdAt === "string" ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : now,
    }];
  }).slice(0, 50);
};

export const containsSensitiveMemory = (value: string) =>
  /(?:password|passcode|passphrase|one[- ]time password|\botp\b|api[\s_-]*key|access[\s_-]*token|refresh[\s_-]*token|private[\s_-]*key|secret|পাসওয়ার্ড|পাসকোড|ওটিপি|গোপন কোড|এপিআই কী)/iu.test(value)
  || /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/iu.test(value)
  || /(?:\+?\d[\d ()-]{8,}\d)/u.test(value);

export const extractExplicitMemoryRequest = (message: string) => {
  const text = message.trim();
  const match = text.match(/^(?:(?:please|kindly)\s+)?(?:remember(?:\s+(?:this|that))?|save\s+this(?:\s+to\s+memory)?|(?:এটা|এই তথ্যটা|এই কথাটা)?\s*(?:মনে রাখো|মনে রেখো|মেমোরিতে রাখো))\s*[:：,\-]?\s*([\s\S]+)$/iu);
  const content = match?.[1]?.trim().replace(/^['"“”‘’]+|['"“”‘’]+$/gu, "").slice(0, 500) ?? "";
  if (!content) return null;
  if (containsSensitiveMemory(content)) return { content: "", sensitive: true as const };
  return { content, sensitive: false as const };
};

export const inferMemoryCategory = (content: string): AiMemoryCategory => {
  if (/(project|প্রজেক্ট|প্রকল্প|website|app|অ্যাপ)/iu.test(content)) return "project";
  if (/(learn|study|পড়া|শিখ|পাঠ|skill|দক্ষতা)/iu.test(content)) return "learning";
  if (/(prefer|পছন্দ|ভাষা|language|উত্তর|style)/iu.test(content)) return "preferences";
  if (/(task|কাজ|করতে হবে|অসমাপ্ত|পরের ধাপ)/iu.test(content)) return "tasks";
  if (/(সিদ্ধান্ত|decision|নির্ধারণ|ঠিক করেছি)/iu.test(content)) return "decisions";
  if (/(আমি|আমার|নাম|বয়স|বয়স|batch|ব্যাচ)/iu.test(content)) return "profile";
  return "conversation";
};

export const addAiMemoryEntry = (entries: AiMemoryEntry[], entry: AiMemoryEntry): AiMemoryEntry[] => {
  if (!entry.content.trim() || containsSensitiveMemory(entry.content)) return entries;
  const normalized = entry.content.trim().toLocaleLowerCase();
  const existing = entries.find((item) => item.category === entry.category && item.content.trim().toLocaleLowerCase() === normalized);
  if (existing) {
    return entries.map((item) => item.id === existing.id ? { ...item, updatedAt: entry.updatedAt } : item);
  }
  return [entry, ...entries].slice(0, 50);
};