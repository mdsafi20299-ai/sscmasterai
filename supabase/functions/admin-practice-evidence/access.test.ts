import { isClaimEvidenceAttachment, isSafePracticeEvidencePath } from "./access.ts";

Deno.test("only an attachment on the current claim is allowed", () => {
  const evidence = { attachments: [{ path: "student/attempt/photo.png" }] };
  if (!isClaimEvidenceAttachment(evidence, "student/attempt/photo.png")) throw new Error("listed attachment was rejected");
  if (isClaimEvidenceAttachment(evidence, "student/other/private.png")) throw new Error("unlisted path was allowed");
});

Deno.test("unsafe storage paths are rejected", () => {
  if (isSafePracticeEvidencePath("../private/photo.png")) throw new Error("traversal path was allowed");
  if (isSafePracticeEvidencePath("/student/photo.png")) throw new Error("absolute path was allowed");
  if (isSafePracticeEvidencePath("student\\photo.png")) throw new Error("backslash path was allowed");
});