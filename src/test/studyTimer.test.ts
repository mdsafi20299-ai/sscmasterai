import { describe, expect, it } from "vitest";
import { STUDY_TIMER_MINUTES } from "@/lib/studyTimer";

describe("study timer choices", () => {
  it("offers the requested 30, 60, 120, and 180 minute goals", () => {
    expect(STUDY_TIMER_MINUTES).toEqual([30, 60, 120, 180]);
  });
});