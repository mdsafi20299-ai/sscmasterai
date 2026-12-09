type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function isSafePracticeEvidencePath(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 1024) return false;
  if (value.startsWith("/") || value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return false;
  return value.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

export function isClaimEvidenceAttachment(evidence: unknown, candidatePath: unknown): candidatePath is string {
  if (!isSafePracticeEvidencePath(candidatePath) || !isRecord(evidence) || !Array.isArray(evidence.attachments)) return false;
  return evidence.attachments.some((attachment) =>
    isRecord(attachment) && attachment.path === candidatePath);
}