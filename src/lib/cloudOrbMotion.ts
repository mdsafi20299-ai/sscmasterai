export type CloudOrbState = "idle" | "listening" | "thinking" | "speaking" | "paused" | "blocked" | "error";

/** Detects a speech-like rise above the slower audio envelope, shared by orb and heartbeat. */
export function voiceOnsetStrength(fastLevel: number, slowLevel: number) {
  const fast = Number.isFinite(fastLevel) ? Math.min(1, Math.max(0, fastLevel)) : 0;
  const slow = Number.isFinite(slowLevel) ? Math.min(1, Math.max(0, slowLevel)) : 0;
  return Math.min(1, Math.max(0, fast - slow - 0.08) * 4);
}

/**
 * Per-state motion for the cloud orb: idle floats gently, listening follows the
 * microphone level, thinking swirls slowly, speaking pulses with the voice.
 */
export function cloudOrbMotion(state: CloudOrbState, input: number, output: number, smokeSpeed = 1) {
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const speedMultiplier = Number.isFinite(smokeSpeed) ? Math.min(8, Math.max(1, smokeSpeed)) : 1;
  const amplitude = state === "listening" ? clamp(input) : state === "speaking" ? clamp(output) : 0;
  const smokeBase = state === "thinking" ? 0.5 : state === "listening" || state === "speaking" ? 0.42 : state === "idle" ? 0.38 : 0.16;
  // Idle clouds keep drifting on their own; real audio only adds energy on top.
  const base = state === "thinking" ? 0.95 : state === "paused" ? 0.22 : state === "blocked" || state === "error" ? 0.16 : 0.62;
  return {
    amplitude,
    smokeDensity: Math.min(3.5, (smokeBase + amplitude * 0.5) * speedMultiplier),
    speed: (base + amplitude * 1.1) * speedMultiplier,
    swirl: state === "thinking" ? 0.35 : state === "paused" || state === "blocked" || state === "error" ? 0.04 : 0.12 + amplitude * 0.3,
    pulse: state === "speaking" ? amplitude * 0.06 : state === "listening" ? amplitude * 0.03 : 0,
    float: state === "idle" ? 0.015 : state === "paused" ? 0.006 : 0,
    // The white cloud bank climbs inside the sphere with the measured voice, and a little while thinking.
    rise: state === "thinking" ? 0.04 : amplitude * 0.14,
  };
}

/**
 * Drag stretch for the voice ball: pulling it elongates the ball toward the
 * pointer (up to 30% longer), never beyond, and nothing happens for tiny moves.
 */
export function orbStretch(dx: number, dy: number, size: number) {
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || size <= 0 || distance < 4) return { angle: 0, scale: 1, shift: 0 };
  const pull = Math.min(1, distance / (size * 1.2));
  return { angle: Math.atan2(dy, dx), scale: 1 + pull * 0.3, shift: pull * size * 0.12 };
}
