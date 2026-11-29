import { describe, expect, it } from "vitest";
import {
  ADMIN_LIVENESS_STEP_IDS,
  faceObservationFromLandmarks,
  isAdminLivenessStepSatisfied,
  isValidSelfDeclaredAdminAge,
} from "@/lib/adminVerificationRules";

describe("Admin verification rules", () => {
  it("keeps the existing self-declared 18+ age requirement", () => {
    expect(isValidSelfDeclaredAdminAge("18")).toBe(true);
    expect(isValidSelfDeclaredAdminAge("17")).toBe(false);
  });

  it("rejects ages outside the supported numeric range", () => {
    expect(isValidSelfDeclaredAdminAge("121")).toBe(false);
    expect(isValidSelfDeclaredAdminAge("18.5")).toBe(false);
  });

  it("requires center, four movements, and three complete blink cycles", () => {
    expect(ADMIN_LIVENESS_STEP_IDS).toHaveLength(11);
    expect(ADMIN_LIVENESS_STEP_IDS.filter((step) => step.startsWith("blink-close"))).toHaveLength(3);
    expect(ADMIN_LIVENESS_STEP_IDS.filter((step) => step.startsWith("blink-open"))).toHaveLength(3);
  });

  it("uses a face bounding box and mirrors horizontal movement for the front-camera preview", () => {
    expect(faceObservationFromLandmarks([{ x: 0.2, y: 0.2 }, { x: 0.6, y: 0.8 }], 0, 0)).toEqual({
      centerX: 0.6,
      centerY: 0.5,
      leftEyeBlink: 0,
      rightEyeBlink: 0,
    });
    expect(faceObservationFromLandmarks([], 0, 0)).toBeNull();
  });

  it("accepts a requested movement only after the face reaches its target", () => {
    expect(isAdminLivenessStepSatisfied("right", { centerX: 0.66, centerY: 0.5, leftEyeBlink: 0, rightEyeBlink: 0 })).toBe(true);
    expect(isAdminLivenessStepSatisfied("right", { centerX: 0.55, centerY: 0.5, leftEyeBlink: 0, rightEyeBlink: 0 })).toBe(false);
  });

  it("requires both eyes to close and reopen for each blink prompt", () => {
    expect(isAdminLivenessStepSatisfied("blink-close-1", { centerX: 0.5, centerY: 0.5, leftEyeBlink: 0.6, rightEyeBlink: 0.6 })).toBe(true);
    expect(isAdminLivenessStepSatisfied("blink-open-1", { centerX: 0.5, centerY: 0.5, leftEyeBlink: 0.1, rightEyeBlink: 0.1 })).toBe(true);
    expect(isAdminLivenessStepSatisfied("blink-close-1", { centerX: 0.5, centerY: 0.5, leftEyeBlink: 0.6, rightEyeBlink: 0.2 })).toBe(false);
  });
});