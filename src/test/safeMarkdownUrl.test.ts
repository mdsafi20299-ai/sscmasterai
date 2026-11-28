import { describe, expect, it } from "vitest";
import { safeMarkdownUrl } from "@/lib/safeMarkdownUrl";

describe("AI Markdown link safety", () => {
  it("keeps HTTPS and HTTP resources clickable", () => {
    expect(safeMarkdownUrl("https://example.com/resource")).toBe("https://example.com/resource");
    expect(safeMarkdownUrl("http://example.com/resource")).toBe("http://example.com/resource");
  });

  it("rejects unsafe and unsupported schemes", () => {
    expect(safeMarkdownUrl("javascript:alert(1)")).toBeNull();
    expect(safeMarkdownUrl("data:text/html,hi")).toBeNull();
    expect(safeMarkdownUrl("ftp://example.com/file")).toBeNull();
    expect(safeMarkdownUrl("//example.com/path")).toBeNull();
  });

  it("preserves app-relative navigation and anchors", () => {
    expect(safeMarkdownUrl("/subscription")).toBe("/subscription");
    expect(safeMarkdownUrl("#section")).toBe("#section");
  });
});