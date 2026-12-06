import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/htmlEscape";

describe("escapeHtml", () => {
  it("turns injected markup in exam text into plain text", () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;",
    );
  });

  it("keeps Bangla question wording readable", () => {
    expect(escapeHtml("সূর্যের আলো ___ থেকে আসে।")).toBe("সূর্যের আলো ___ থেকে আসে।");
  });

  it("escapes quotes and ampersands used inside answer options", () => {
    expect(escapeHtml(`A & B's "answer"`)).toBe("A &amp; B&#39;s &quot;answer&quot;");
  });

  it("renders numbers as text", () => {
    expect(escapeHtml(42)).toBe("42");
  });
});
