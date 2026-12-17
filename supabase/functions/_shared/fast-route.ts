/** How long to go straight to the backup after Lovable AI reports that its credits are finished. */
export const GATEWAY_COOLDOWN_MS = 5 * 60_000;

let gatewayRefusedUntil = 0;

/** True while a recent "credits finished" refusal makes another Lovable AI attempt a wasted round trip. */
export function shouldSkipGateway(now: number, refusedUntil: number, backupReady: boolean): boolean {
  return backupReady && now < refusedUntil;
}
export function noteGatewayOutOfCredits(now = Date.now()): void { gatewayRefusedUntil = now + GATEWAY_COOLDOWN_MS; }
export function gatewayOnCooldown(backupReady: boolean, now = Date.now()): boolean {
  return shouldSkipGateway(now, gatewayRefusedUntil, backupReady);
}

/** A short, plain question that the fastest model answers well. */
export function isQuickQuestion(text: string): boolean {
  const clean = text.trim();
  if (!clean || clean.length > 160 || clean.includes("\n")) return false;
  return !/(ব্যাখ্যা|বিস্তারিত|প্রমাণ|সমাধান|রচনা|অনুচ্ছেদ|explain|prove|solve|essay|step|derive|code|program|কোড)/iu.test(clean);
}

/** The model the student picked always answers; only an unpicked voice call uses the fastest engine. */
export function pickChatEngine<Engine extends string>(options: {
  selected: Engine; fastest: Engine; premium: boolean; modelChosenByUser: boolean;
  voice: boolean; message: string; hasImages: boolean; deepMode: boolean;
}): Engine {
  if (options.modelChosenByUser || options.premium || options.hasImages || options.deepMode) return options.selected;
  return options.voice ? options.fastest : options.selected;
}

export const VOICE_CALL_STYLE = "This is a live voice call. Answer the user's latest question or request itself first; never respond to a real question with only small talk, 'How are you?', or a generic offer. Match the user's language and selected persona in a warm, friendly way. For a greeting alone, reply naturally and briefly; for a question or task, give the direct answer first and enough short spoken explanation to be useful, adding detail when the student asks. Ask a follow-up only when an essential detail is missing. Keep speech clear and natural; output clean speech text only, with no Markdown, headings, bullets, tables, code blocks, emojis, or suggested follow-up lists.";
