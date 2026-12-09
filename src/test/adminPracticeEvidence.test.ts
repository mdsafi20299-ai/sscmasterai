import { describe, expect, it } from "vitest";
import { isClaimEvidenceAttachment, isSafePracticeEvidencePath } from "../../supabase/functions/admin-practice-evidence/access";

describe("admin practice evidence access", () => {
  it("allows only a path listed in the current claim evidence", () => {
    const evidence = { attachments: [{ path: "student/attempt/photo.png" }] };
    expect(isClaimEvidenceAttachment(evidence, "student/attempt/photo.png")).toBe(true);
    expect(isClaimEvidenceAttachment(evidence, "student/other/private.png")).toBe(false);
  });

  it("rejects unsafe storage paths", () => {
    expect(isSafePracticeEvidencePath("../private/photo.png")).toBe(false);
    expect(isSafePracticeEvidencePath("/student/photo.png")).toBe(false);
    expect(isSafePracticeEvidencePath("student\\photo.png")).toBe(false);
  });

  it("rejects claim evidence without an attachment list", () => {
    expect(isClaimEvidenceAttachment({ kind: "lesson" }, "student/attempt/photo.png")).toBe(false);
  });
});