import { describe, expect, it } from "vitest";
import { cloudOrbMotion, voiceOnsetStrength } from "@/lib/cloudOrbMotion";

describe("real voice orb activity", () => {
  it("reacts only to microphone data while listening", () => {
    expect(cloudOrbMotion("listening", 0.7, 1).amplitude).toBe(0.7);
  });
  it("reacts only to playback data while speaking", () => {
    expect(cloudOrbMotion("speaking", 1, 0.4).amplitude).toBe(0.4);
  });
  it("does not invent audio activity without audio", () => {
    expect(cloudOrbMotion("thinking", 1, 1).amplitude).toBe(0);
    expect(cloudOrbMotion("speaking", 0, Number.NaN).amplitude).toBe(0);
    expect(cloudOrbMotion("idle", 1, 1).amplitude).toBe(0);
    expect(cloudOrbMotion("speaking", 0, 0).pulse).toBe(0);
    expect(cloudOrbMotion("speaking", 0, 0).speed).toBe(cloudOrbMotion("idle", 0, 0).speed);
  });
  it("keeps paused and error states calm and independent of audio", () => {
    expect(cloudOrbMotion("paused", 1, 1).amplitude).toBe(0);
    expect(cloudOrbMotion("error", 1, 1).amplitude).toBe(0);
    expect(cloudOrbMotion("paused", 0, 0).speed).toBeLessThan(cloudOrbMotion("idle", 0, 0).speed);
  });
  it("scales smoke speed from 0.5x to 3x and clamps invalid extremes", () => {
    const normal = cloudOrbMotion("idle", 0, 0, 1).speed;
    expect(cloudOrbMotion("idle", 0, 0, 0.5).speed).toBeCloseTo(normal * 0.5);
    expect(cloudOrbMotion("idle", 0, 0, 3).speed).toBeCloseTo(normal * 3);
    expect(cloudOrbMotion("idle", 0, 0, 9).speed).toBeCloseTo(normal * 3);
    expect(cloudOrbMotion("idle", 0, 0, Number.NaN).speed).toBeCloseTo(normal);
  });
  it("keeps the idle clouds drifting on their own and speeds up with real voice", () => {
    expect(cloudOrbMotion("idle", 0, 0).speed).toBeGreaterThanOrEqual(0.3);
    expect(cloudOrbMotion("speaking", 0, 0.8).speed).toBeGreaterThan(cloudOrbMotion("speaking", 0, 0.2).speed);
    expect(cloudOrbMotion("listening", 0.8, 0).swirl).toBeGreaterThan(cloudOrbMotion("idle", 0, 0).swirl);
  });
  it("adds denser internal mist as real mic and playback levels rise", () => {
    expect(cloudOrbMotion("idle", 0, 0).smokeDensity).toBeGreaterThan(0);
    expect(cloudOrbMotion("listening", 0.8, 0).smokeDensity).toBeGreaterThan(cloudOrbMotion("listening", 0.2, 0).smokeDensity);
    expect(cloudOrbMotion("speaking", 0, 0.8).smokeDensity).toBeGreaterThan(cloudOrbMotion("speaking", 0, 0.2).smokeDensity);
    expect(cloudOrbMotion("paused", 1, 1).smokeDensity).toBeLessThan(cloudOrbMotion("idle", 0, 0).smokeDensity);
  });
  it("lifts the cloud bank only with measured voice", () => {
    expect(cloudOrbMotion("idle", 1, 1).rise).toBe(0);
    expect(cloudOrbMotion("speaking", 0, 0).rise).toBe(0);
    expect(cloudOrbMotion("speaking", 0, 0.9).rise).toBeGreaterThan(cloudOrbMotion("speaking", 0, 0.3).rise);
    expect(cloudOrbMotion("listening", 0.9, 0).rise).toBeGreaterThan(0);
  });
  it("blinks the smoke and heartbeat on sharp real-audio rises, not steady background levels", () => {
    expect(voiceOnsetStrength(0.72, 0.18)).toBeGreaterThan(0.5);
    expect(voiceOnsetStrength(0.42, 0.42)).toBe(0);
    expect(voiceOnsetStrength(Number.NaN, 0)).toBe(0);
  });
});
