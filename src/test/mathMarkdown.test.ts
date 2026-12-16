import { describe, expect, it } from "vitest";
import { normalizeMathMarkdown } from "@/lib/mathMarkdown";

 describe("normalizeMathMarkdown", () => {
  it("converts inline LaTeX delimiters without leaving raw slash parentheses", () => {
    expect(normalizeMathMarkdown("সূত্র \\(x^2+1\\) দেখাও")).toBe("সূত্র $x^2+1$ দেখাও");
  });
  it("converts display equations and preserves existing dollar math", () => {
    expect(normalizeMathMarkdown("\\[a^2+b^2=c^2\\]\n$y=mx$")).toContain("$$a^2+b^2=c^2$$");
    expect(normalizeMathMarkdown("$y=mx$")).toBe("$y=mx$");
  });
  it("does not alter LaTeX examples inside code fences", () => {
    const source = "```text\n\\(x^2\\)\n```";
    expect(normalizeMathMarkdown(source)).toBe(source);
  });
});
