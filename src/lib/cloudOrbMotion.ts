export type CloudOrbState = "idle" | "listening" | "thinking" | "speaking" | "blocked";

/**
 * Per-state motion for the cloud orb: idle floats gently, listening follows the
 * microphone level, thinking swirls slowly, speaking pulses with the voice.
 */
export function cloudOrbMotion(state: CloudOrbState, input: number, output: number) {
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const amplitude = state === "listening" ? clamp(input) : state === "speaking" ? clamp(output) : 0;
  const base = state === "thinking" ? 0.22 : state === "listening" ? 0.14 : state === "speaking" ? 0.12 : state === "blocked" ? 0 : 0.08;
  return {
    amplitude,
    speed: base + amplitude * 0.28,
    swirl: state === "thinking" ? 0.35 : 0,
    pulse: state === "speaking" ? 0.04 + amplitude * 0.06 : state === "listening" ? amplitude * 0.03 : 0,
    float: state === "idle" ? 0.015 : 0,
  };
}
