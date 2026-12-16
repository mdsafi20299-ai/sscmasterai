/**
 * Live voice replies: speak each finished sentence while the rest of the answer
 * is still arriving, instead of waiting for the whole answer.
 */
const SENTENCE_END = /[।.!?…\n]/u;

/** The next stretch of complete sentences after `spoken`, or the remainder once the answer is final. */
export function nextSpeechSegment(text: string, spoken: number, final: boolean, minChars = 12): { segment: string; spoken: number } | null {
  if (final) {
    const rest = text.slice(spoken).trim();
    return rest ? { segment: rest, spoken: text.length } : null;
  }
  // A sentence counts as finished only when something follows it, so "3." of "3.14" is never cut.
  for (let index = text.length - 2; index >= spoken; index -= 1) {
    if (SENTENCE_END.test(text[index]) && /\s/u.test(text[index + 1])) {
      const segment = text.slice(spoken, index + 1).trim();
      return segment.length >= minChars ? { segment, spoken: index + 1 } : null;
    }
  }
  return null;
}

/** Speaks a growing answer one segment at a time; `onSettled` fires once, when the answer is final and nothing is playing. */
export class LiveSpeech {
  private text = "";
  private spoken = 0;
  private speaking = false;
  private final = false;
  private cancelled = false;
  private settled = false;

  constructor(
    private readonly speakSegment: (segment: string, onEnd: () => void) => void,
    private readonly onSettled: () => void,
  ) {}

  /** Latest visible answer text while it is still streaming. */
  update(text: string) {
    if (this.final || this.cancelled) return;
    this.text = text;
    this.pump();
  }

  /** The answer is complete (or failed): speak what is left, then settle. */
  finish(text: string) {
    if (this.final) return;
    this.text = text;
    this.final = true;
    this.pump();
  }

  /** The student interrupted: say nothing more. */
  cancel() {
    this.cancelled = true;
    this.pump();
  }

  private pump() {
    if (this.speaking || this.settled) return;
    const next = this.cancelled ? null : nextSpeechSegment(this.text, this.spoken, this.final);
    if (!next) {
      if (this.final) { this.settled = true; this.onSettled(); }
      return;
    }
    this.spoken = next.spoken;
    this.speaking = true;
    this.speakSegment(next.segment, () => {
      this.speaking = false;
      // Continue after the player has finished its own cleanup for the segment that just ended.
      void Promise.resolve().then(() => this.pump());
    });
  }
}
