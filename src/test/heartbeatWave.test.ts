import { describe, expect, it } from "vitest";
import { beatVariation, ecgWave, heartContraction, HEART_RHYTHM } from "@/lib/heartbeatWave";

describe("realistic heartbeat", () => {
  it("draws P, Q, R, S and T in the order of a real ECG beat", () => {
    expect(ecgWave(0.1)).toBeGreaterThan(0.08);
    expect(ecgWave(0.185)).toBeLessThan(0);
    expect(ecgWave(0.21)).toBeGreaterThan(0.85);
    expect(ecgWave(0.245)).toBeLessThan(0);
    expect(ecgWave(0.42)).toBeGreaterThan(0.2);
    expect(Math.abs(ecgWave(0.8))).toBeLessThan(0.01);
  });
  it("contracts twice per beat: a strong lub, then a softer dub", () => {
    expect(heartContraction(0.24)).toBeGreaterThan(0.9);
    expect(heartContraction(0.48)).toBeGreaterThan(0.4);
    expect(heartContraction(0.48)).toBeLessThan(heartContraction(0.24));
    expect(heartContraction(0.85)).toBeLessThan(0.01);
  });
  it("varies each beat slightly but repeatably", () => {
    expect(beatVariation(3)).toBe(beatVariation(3));
    expect(beatVariation(3)).not.toBe(beatVariation(4));
    for (let beat = 0; beat < 50; beat += 1) {
      expect(beatVariation(beat)).toBeGreaterThanOrEqual(0.93);
      expect(beatVariation(beat)).toBeLessThanOrEqual(1.07);
    }
  });
  it("beats calmly when idle and faster while speaking", () => {
    expect(HEART_RHYTHM.idle.bpm).toBeLessThan(HEART_RHYTHM.listening.bpm);
    expect(HEART_RHYTHM.listening.bpm).toBeLessThan(HEART_RHYTHM.speaking.bpm);
    expect(HEART_RHYTHM.paused.bpm).toBeLessThan(HEART_RHYTHM.idle.bpm);
  });
});
