import { describe, expect, it } from "vitest";
import { MAX_QUESTION_IMAGE_BYTES, validateQuestionImage } from "@/lib/questionSolver";

describe("question image validation", () => {
  it("accepts a supported image at the 3 MB limit", () => {
    expect(MAX_QUESTION_IMAGE_BYTES).toBe(3_000_000);
    expect(validateQuestionImage({ type: "image/jpeg", size: 3_000_000 })).toEqual({ valid: true });
  });

  it("rejects an image larger than 3 MB", () => {
    expect(validateQuestionImage({ type: "image/png", size: 3_000_001 })).toEqual({ valid: false, reason: "too_large" });
  });

  it("rejects unsupported image formats", () => {
    expect(validateQuestionImage({ type: "image/gif", size: 100 })).toEqual({ valid: false, reason: "unsupported_type" });
  });
});