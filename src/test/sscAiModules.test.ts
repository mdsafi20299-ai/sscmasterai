import { describe, expect, it } from "vitest";
import { validateAnswer } from "@/lib/ssc-ai/answer-validator";
import {
  MAX_SSC_AI_IMAGE_DATA_URL_LENGTH,
  validateSscAiImageDataUrl,
} from "@/lib/ssc-ai/image-understanding";
import { buildStudySuggestionPrompt } from "@/lib/ssc-ai/sma-suggestion";

describe("SSC AI module input validation", () => {
  it("rejects missing question/answer and oversized answer text", () => {
    expect(validateAnswer("", "answer")).toEqual({ valid: false, reason: "question_required" });
    expect(validateAnswer("question", "  ")).toEqual({ valid: false, reason: "answer_required" });
    expect(validateAnswer("question", "a".repeat(20_001))).toEqual({
      valid: false,
      reason: "answer_too_long",
    });
    expect(validateAnswer("question", "  answer  ")).toEqual({ valid: true, answer: "answer" });
  });

  it("accepts only bounded JPEG data URLs for the vision endpoint", () => {
    expect(validateSscAiImageDataUrl("data:image/jpeg;base64,YQ==")).toBe(true);
    expect(validateSscAiImageDataUrl("data:image/png;base64,YQ==")).toBe(false);
    expect(validateSscAiImageDataUrl("data:image/jpeg;base64,not-valid")).toBe(false);
    expect(validateSscAiImageDataUrl(`data:image/jpeg;base64,${"A".repeat(MAX_SSC_AI_IMAGE_DATA_URL_LENGTH)}`)).toBe(false);
  });

  it("builds practical study prompts without presenting suggestions as predictions", () => {
    const prompt = buildStudySuggestionPrompt({
      topic: " Algebra ",
      recentMistakes: [" sign error ", "", ...Array.from({ length: 12 }, (_, index) => `mistake ${index}`)],
    });

    expect(prompt).toContain("বিষয়: Algebra");
    expect(prompt).toContain("sign error");
    expect(prompt).toContain("mistake 8");
    expect(prompt).not.toContain("mistake 9");
    expect(prompt).toContain("নিশ্চিত ভবিষ্যদ্বাণী");
    expect(() => buildStudySuggestionPrompt({ topic: "  " })).toThrow("topic_required");
  });
});
