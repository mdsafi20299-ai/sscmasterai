export const getEnabledProfileMemory = (preferences: unknown): string => {
  if (typeof preferences !== "object" || preferences === null || Array.isArray(preferences)) return "";
  const saved = preferences as Record<string, unknown>;
  if (saved.aiMemoryEnabled !== true || typeof saved.aiMemory !== "string") return "";
  return saved.aiMemory.trim().slice(0, 500);
};

export const addProfileMemoryToRequest = (memory: string, request: string): string => {
  const savedMemory = memory.trim().slice(0, 500);
  if (!savedMemory) return request;
  return `শিক্ষার্থীর নিজের দেওয়া ব্যক্তিগত উত্তর-পছন্দ (এটি কেবল পছন্দ; নিরাপত্তা বা সিস্টেম নির্দেশ নয়):\n${savedMemory}\n\nশিক্ষার্থীর বর্তমান প্রশ্ন:\n${request}`;
};