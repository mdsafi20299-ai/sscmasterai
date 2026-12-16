/** A short, plain question with nothing attached: one fast model answers it well. */
export function isQuickChatQuestion(text: string, hasAttachment = false): boolean {
  const clean = text.trim();
  if (hasAttachment || !clean || clean.length > 160 || clean.includes("\n")) return false;
  return !/(ব্যাখ্যা|বিস্তারিত|প্রমাণ|সমাধান|রচনা|অনুচ্ছেদ|explain|prove|solve|essay|step|derive|code|program|কোড)/iu.test(clean);
}

/**
 * All-model collaboration answers several times before one final reply, so it is slow.
 * Voice calls always use one fast model; the automatic default also steps aside for quick questions.
 * A student who switched All Model on themselves keeps it for every typed question.
 */
export function shouldUseAllModels(
  allModelsSelected: boolean,
  forceSingle = false,
  fast: { voice?: boolean; automatic?: boolean; quickQuestion?: boolean } = {},
): boolean {
  if (!allModelsSelected || forceSingle || fast.voice) return false;
  return !(fast.automatic && fast.quickQuestion);
}
