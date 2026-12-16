export const MINIMUM_THINKING_MS = 1000;

/** The request starts immediately; this only keeps the visible Thinking state up briefly. */
export const shouldHoldAnswerReveal = (elapsedMs: number) => elapsedMs < MINIMUM_THINKING_MS;
