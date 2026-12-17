import { describe, expect, it } from "vitest";
import { showsThinking } from "@/lib/chatThinking";

describe("Thinking indicator", () => {
  it("shows the answer the moment its first text arrives", () => {
    expect(showsThinking(true, "")).toBe(true);
    expect(showsThinking(true, "  ")).toBe(true);
    expect(showsThinking(true, "সালোকসংশ্লেষণ")).toBe(false);
  });
  it("is hidden once the answer has finished", () => {
    expect(showsThinking(false, "")).toBe(false);
  });
});
