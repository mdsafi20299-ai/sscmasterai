import { describe, expect, it } from "vitest";
import { DEFAULT_LAB_SETTINGS, VOICE_SPEEDS, labCameraPosition, narrationVoice, sanitizeLabSettings } from "@/lib/labControls";

describe("3D Learning Lab control panel", () => {
  it("offers voice speeds from 0.5x to 2.0x", () => {
    expect([...VOICE_SPEEDS]).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
  });
  it("turns the controls into the real narration rate and 0–100% volume", () => {
    expect(narrationVoice({ ...DEFAULT_LAB_SETTINGS, voiceSpeed: 1.5, volume: 40 })).toEqual({ rate: 1.5, volume: 0.4 });
    expect(narrationVoice({ ...DEFAULT_LAB_SETTINGS, volume: 0 }).volume).toBe(0);
  });
  it("restores only valid saved settings", () => {
    expect(sanitizeLabSettings({ voiceSpeed: 2, volume: 250, style: "4d", captions: false })).toEqual({ voiceSpeed: 2, volume: 100, style: "4d", captions: false });
    expect(sanitizeLabSettings({ voiceSpeed: 9, volume: "loud", style: "5d" })).toEqual(DEFAULT_LAB_SETTINGS);
    expect(sanitizeLabSettings(null)).toEqual(DEFAULT_LAB_SETTINGS);
  });
  it("leaves the 3D camera to the student, fixes it flat in 2D and circles it in 4D", () => {
    expect(labCameraPosition("3d", 7, { topDown: false, angle: 0, time: 0 })).toBeNull();
    expect(labCameraPosition("2d", 7, { topDown: false, angle: 1, time: 5 })).toEqual([0, 0, 7]);
    expect(labCameraPosition("2d", 10, { topDown: true, angle: 1, time: 5 })?.[1]).toBe(10);
    const first = labCameraPosition("4d", 7, { topDown: false, angle: 0, time: 0 })!;
    const later = labCameraPosition("4d", 7, { topDown: false, angle: 1, time: 2 })!;
    expect(later).not.toEqual(first);
    expect(Math.hypot(...later)).toBeCloseTo(7, 5);
  });
});
