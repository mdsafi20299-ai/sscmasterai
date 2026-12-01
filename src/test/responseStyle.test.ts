import { describe, expect, it } from "vitest";
import { getResponseStyleInstruction, STRUCTURED_RESPONSE_MODES } from "../../supabase/functions/_shared/response-style";

describe("shared AI response style", () => {
  it("keeps conversational chat free of forced follow-up formatting", () => {
    const instruction = getResponseStyleInstruction("omni-assistant");
    expect(instruction.length).toBeGreaterThan(0);
    expect(instruction).not.toContain("exactly three");
    expect(instruction).not.toContain("[[SSC_FOLLOW_UPS]]");
  });

  it("leaves skill-practice output structure to its dedicated prompt", () => {
    expect(STRUCTURED_RESPONSE_MODES.has("skill-practice")).toBe(true);
    expect(getResponseStyleInstruction("skill-practice")).toBe("");
  });

  it("uses one shared readable response rule across conversational modes", () => {
    const instructions = [undefined, "omni-assistant", "ask", "do-anything", "question-bank", "coder"]
      .map((mode) => getResponseStyleInstruction(mode));

    expect(instructions.every((instruction) => instruction.length > 0)).toBe(true);
    expect(new Set(instructions).size).toBe(1);
  });
});