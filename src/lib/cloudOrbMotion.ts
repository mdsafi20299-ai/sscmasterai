export type CloudOrbState = "idle" | "listening" | "thinking" | "speaking" | "paused" | "blocked" | "error";

/**
 * Per-state motion for the cloud orb: idle floats gently, listening follows the
 * microphone level, thinking swirls slowly, speaking pulses with the voice.
 */
export function cloudOrbMotion(state: CloudOrbState, input: number, output: number) {
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const amplitude = state === "listening" ? clamp(input) : state === "speaking" ? clamp(output) : 0;
  const base = state === "thinking" ? 0.22 : state === "paused" ? 0.06 : state === "blocked" || state === "error" ? 0.04 : 0.08;
  return {
    amplitude,
    speed: base + amplitude * 0.28,
    swirl: state === "thinking" ? 0.35 : 0,
    pulse: state === "speaking" ? amplitude * 0.06 : state === "listening" ? amplitude * 0.03 : 0,
    float: state === "idle" ? 0.015 : state === "paused" ? 0.006 : 0,
  };
}
