export const MINIMUM_THINKING_MS = 1000;

/** "Thinking…" shows only until the first answer text arrives; arrived text is never held back. */
export const showsThinking = (streaming: boolean, answerText: string) => streaming && !answerText.trim();
