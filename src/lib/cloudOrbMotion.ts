export type CloudOrbState = "idle" | "listening" | "thinking" | "speaking" | "blocked";

export function cloudOrbMotion(state: CloudOrbState, input: number, output: number) {
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const amplitude = state === "listening" ? clamp(input) : state === "speaking" ? clamp(output) : 0;
  return { amplitude, speed: (state === "thinking" ? 0.22 : 0.09) + amplitude * 0.28 };
}