export const MAX_QUESTION_IMAGE_BYTES = 3_000_000;

const supportedImageTypes: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type QuestionImageValidation =
  | { valid: true }
  | { valid: false; reason: "unsupported_type" | "too_large" };

export const validateQuestionImage = (image: Pick<File, "size" | "type">): QuestionImageValidation => {
  if (!supportedImageTypes.has(image.type)) return { valid: false, reason: "unsupported_type" };
  if (image.size > MAX_QUESTION_IMAGE_BYTES) return { valid: false, reason: "too_large" };
  return { valid: true };
};