export const MIN_SUPER_ADMIN_AGE = 18;
export const MAX_SUPER_ADMIN_AGE = 120;

export const isValidSelfDeclaredAdminAge = (value: string): boolean => {
  if (!/^\d{1,3}$/.test(value)) return false;
  const age = Number(value);
  return Number.isInteger(age) && age >= MIN_SUPER_ADMIN_AGE && age <= MAX_SUPER_ADMIN_AGE;
};

export const ADMIN_LIVENESS_STEP_IDS = [
  "center",
  "right",
  "left",
  "up",
  "down",
  "blink-close-1",
  "blink-open-1",
  "blink-close-2",
  "blink-open-2",
  "blink-close-3",
  "blink-open-3",
] as const;

export type AdminLivenessStepId = (typeof ADMIN_LIVENESS_STEP_IDS)[number];

export type AdminFaceObservation = {
  centerX: number;
  centerY: number;
  leftEyeBlink: number;
  rightEyeBlink: number;
};

export const faceObservationFromLandmarks = (
  landmarks: ReadonlyArray<{ x: number; y: number }>,
  leftEyeBlink: number,
  rightEyeBlink: number,
): AdminFaceObservation | null => {
  if (landmarks.length === 0) return null;

  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (const point of landmarks) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }

  return {
    centerX: 1 - (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    leftEyeBlink,
    rightEyeBlink,
  };
};

export const isAdminLivenessStepSatisfied = (
  step: AdminLivenessStepId,
  observation: AdminFaceObservation | null,
): boolean => {
  if (!observation) return false;

  switch (step) {
    case "center":
      return observation.centerX >= 0.38 && observation.centerX <= 0.62 && observation.centerY >= 0.34 && observation.centerY <= 0.66;
    case "right":
      return observation.centerX >= 0.66;
    case "left":
      return observation.centerX <= 0.34;
    case "up":
      return observation.centerY <= 0.30;
    case "down":
      return observation.centerY >= 0.70;
    case "blink-close-1":
    case "blink-close-2":
    case "blink-close-3":
      return observation.leftEyeBlink >= 0.55 && observation.rightEyeBlink >= 0.55;
    case "blink-open-1":
    case "blink-open-2":
    case "blink-open-3":
      return observation.leftEyeBlink <= 0.25 && observation.rightEyeBlink <= 0.25;
  }
  return false;
};