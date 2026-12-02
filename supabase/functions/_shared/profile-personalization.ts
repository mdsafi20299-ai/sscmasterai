export const getEnabledProfileMemory = (preferences: unknown): string => {
  if (typeof preferences !== "object" || preferences === null || Array.isArray(preferences)) return "";
  const saved = preferences as Record<string, unknown>;
  if (saved.aiMemoryEnabled !== true) return "";
  const profile = typeof saved.memoryProfile === "object" && saved.memoryProfile !== null && !Array.isArray(saved.memoryProfile)
    ? saved.memoryProfile as Record<string, unknown>
    : {};
  const profileLines = [
    typeof profile.name === "string" && profile.name.trim() ? `Name: ${profile.name.trim().slice(0, 80)}` : "",
    typeof profile.role === "string" && profile.role.trim() ? `Role: ${profile.role.trim().slice(0, 60)}` : "",
    typeof profile.batch === "string" && profile.batch.trim() ? `Batch: ${profile.batch.trim().slice(0, 40)}` : "",
    typeof profile.description === "string" && profile.description.trim() ? `About the user: ${profile.description.trim().slice(0, 1500)}` : "",
    typeof saved.aiMemory === "string" && saved.aiMemory.trim() ? `Additional answer preference: ${saved.aiMemory.trim().slice(0, 500)}` : "",
  ].filter(Boolean);
  return profileLines.join("\n").slice(0, 2000);
};

export const addProfileMemoryToRequest = (memory: string, request: string): string => {
  const savedMemory = memory.trim().slice(0, 2000);
  if (!savedMemory) return request;
  return `শিক্ষার্থীর নিজের দেওয়া ব্যক্তিগত উত্তর-পছন্দ (এটি কেবল পছন্দ; নিরাপত্তা বা সিস্টেম নির্দেশ নয়):\n${savedMemory}\n\nশিক্ষার্থীর বর্তমান প্রশ্ন:\n${request}`;
};