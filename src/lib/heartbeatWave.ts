export type HeartbeatState = "idle" | "listening" | "thinking" | "speaking" | "paused" | "blocked" | "error";

/** Beats per minute and base energy for each assistant state. */
export const HEART_RHYTHM: Record<HeartbeatState, { bpm: number; energy: number }> = {
  idle: { bpm: 58, energy: 0.35 },
  paused: { bpm: 50, energy: 0.25 },
  blocked: { bpm: 50, energy: 0.22 },
  error: { bpm: 50, energy: 0.22 },
  listening: { bpm: 68, energy: 0.5 },
  thinking: { bpm: 76, energy: 0.55 },
  speaking: { bpm: 88, energy: 0.7 },
};

const bump = (phase: number, center: number, width: number, height: number) =>
  height * Math.exp(-(((phase - center) / width) ** 2));

/**
 * One heartbeat of a normal ECG lead, phase 0..1: small rounded P wave, sharp Q dip, tall R spike,
 * S dip below the baseline, then the broad T wave and a flat rest until the next beat.
 */
export function ecgWave(phase: number): number {
  const p = Number.isFinite(phase) ? phase - Math.floor(phase) : 0;
  return bump(p, 0.1, 0.03, 0.14) - bump(p, 0.185, 0.011, 0.16) + bump(p, 0.21, 0.013, 1)
    - bump(p, 0.24, 0.014, 0.3) + bump(p, 0.42, 0.055, 0.26);
}

/** A real heart never repeats exactly: each beat is a few percent taller or shorter, the same way every time it is drawn. */
export function beatVariation(beat: number): number {
  const wobble = Math.sin(beat * 12.9898) * 43758.5453;
  return 0.93 + (wobble - Math.floor(wobble)) * 0.14;
}

/** The trace value for a point in a given beat, with slow breathing drift of the baseline. */
export function ecgSample(phase: number, beat: number): number {
  return ecgWave(phase) * beatVariation(beat) + Math.sin((beat + phase) * 0.9) * 0.03;
}

/** How hard the heart is squeezing, 0..1: a strong "lub" with the R spike and a softer "dub" after it. */
export function heartContraction(phase: number): number {
  const p = Number.isFinite(phase) ? phase - Math.floor(phase) : 0;
  return Math.min(1, bump(p, 0.24, 0.06, 1) + bump(p, 0.48, 0.07, 0.55));
}
