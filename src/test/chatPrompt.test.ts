import { describe, expect, it } from "vitest";
import { isSimpleGreeting } from "../../supabase/functions/_shared/chat-prompt";

describe("simple chat greetings", () => {
  it("recognizes short English and Bangla greetings", () => {
    expect(isSimpleGreeting("Hi!")).toBe(true);
    expect(isSimpleGreeting("  হ্যালো। ")).toBe(true);
    expect(isSimpleGreeting("How are you?")).toBe(true);
  });

  it("does not treat a question or instruction as only a greeting", () => {
    expect(isSimpleGreeting("Hi, can you solve this?" )).toBe(false);
  });
});