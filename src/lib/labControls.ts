/** 3D Learning Lab control panel rules, kept pure so every control is testable. */
export const VOICE_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type LabStyle = "2d" | "3d" | "4d";
export type LabSettings = { voiceSpeed: number; volume: number; style: LabStyle; captions: boolean };
export const DEFAULT_LAB_SETTINGS: LabSettings = { voiceSpeed: 1, volume: 80, style: "3d", captions: true };
const KEY = "ssc-3d-lab-controls-v1";

/** Accepts only the offered speeds, a 0–100 volume and a known style; anything else falls back to the default. */
export function sanitizeLabSettings(value: unknown): LabSettings {
  const record = typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
  const speed = VOICE_SPEEDS.find((item) => item === record.voiceSpeed) ?? DEFAULT_LAB_SETTINGS.voiceSpeed;
  const volume = typeof record.volume === "number" && Number.isFinite(record.volume) ? Math.min(100, Math.max(0, Math.round(record.volume))) : DEFAULT_LAB_SETTINGS.volume;
  const style = record.style === "2d" || record.style === "4d" ? record.style : "3d";
  return { voiceSpeed: speed, volume, style, captions: record.captions !== false };
}

export function loadLabSettings(): LabSettings {
  try { return sanitizeLabSettings(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return DEFAULT_LAB_SETTINGS; }
}
export function saveLabSettings(settings: LabSettings) {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* The controls still work for this visit. */ }
}

/** What the narration voice is told: speed as its rate, the slider as a 0–1 volume. */
export function narrationVoice(settings: LabSettings): { rate: number; volume: number } {
  return { rate: settings.voiceSpeed, volume: settings.volume / 100 };
}

/**
 * Where the camera sits for each visual style, given how far it is from the model.
 * 2D is a flat, fixed view (top-down for orbits, front for everything else); 4D circles the model with a slow rise and fall.
 */
export function labCameraPosition(style: LabStyle, distance: number, options: { topDown: boolean; angle: number; time: number }): [number, number, number] | null {
  const d = Number.isFinite(distance) && distance > 0 ? distance : 7;
  if (style === "3d") return null;
  if (style === "2d") return options.topDown ? [0, d, 0.001] : [0, 0, d];
  const y = d * (0.42 + Math.sin(options.time * 0.5) * 0.16);
  const flat = Math.sqrt(Math.max(1, d * d - y * y));
  return [Math.cos(options.angle) * flat, y, Math.sin(options.angle) * flat];
}
