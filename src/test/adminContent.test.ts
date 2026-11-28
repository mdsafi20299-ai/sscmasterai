import { describe, expect, it } from "vitest";
import { extractDraft } from "@/lib/adminContent";

describe("Admin AI content action allowlist", () => {
  it("accepts a previewable quiz draft", () => {
    const result = extractDraft('```json\n{"kind":"quiz","title":"SSC Science","questions":[]}\n```');
    expect(result).toMatchObject({ kind: "quiz", title: "SSC Science" });
  });

  it("rejects action-like content kinds that cannot be published", () => {
    const result = extractDraft('```json\n{"kind":"delete_user","title":"Remove account"}\n```');
    expect(result).toBeNull();
  });
});