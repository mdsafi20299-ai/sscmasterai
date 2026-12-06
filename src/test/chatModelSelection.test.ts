import { describe, expect, it } from "vitest";
import { shouldUseAllModels } from "@/lib/chatModelSelection";

describe("explicit AI model selection", () => {
  it("routes All Model to collaboration", () => {
    expect(shouldUseAllModels(true)).toBe(true);
  });
  it("routes a single selected model to the single-model request", () => {
    expect(shouldUseAllModels(false)).toBe(false);
  });
  it("keeps forced single-model actions out of collaboration", () => {
    expect(shouldUseAllModels(true, true)).toBe(false);
  });
});