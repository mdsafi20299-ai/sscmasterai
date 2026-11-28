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
});