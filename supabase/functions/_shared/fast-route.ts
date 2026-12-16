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

/** Voice calls and quick questions use the fastest engine unless the student picked a model or the task needs more. */
export function pickChatEngine<Engine extends string>(options: {
  selected: Engine; fastest: Engine; premium: boolean; modelChosenByUser: boolean;
  voice: boolean; message: string; hasImages: boolean; deepMode: boolean;
}): Engine {
  if (options.premium || options.hasImages || options.deepMode) return options.selected;
  if (options.voice) return options.fastest;
  return !options.modelChosenByUser && isQuickQuestion(options.message) ? options.fastest : options.selected;
}

export const VOICE_CALL_STYLE = "This is a live voice call. Say the direct answer in the first short sentence, then add at most two or three short spoken sentences unless the student asks for more detail. Output clean speech text only: no Markdown, headings, bullets, tables, code blocks, emojis or suggested follow-up lists.";
