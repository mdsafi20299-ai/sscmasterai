export const MAX_SOLVER_QUESTION_LENGTH = 8_000;
export const MAX_SOLVER_IMAGE_DATA_LENGTH = 4_200_000;
export const MAX_SOLVER_IMAGES = 10;
export const MAX_SOLVER_TOTAL_IMAGE_LENGTH = 12_000_000;

export type SolverPayload = {
  question: string;
  imageData: string;
  images: string[];
};

export type SolverPayloadValidation =
  | { valid: true; payload: SolverPayload }
  | { valid: false; status: 400 | 413; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const IMAGE_DATA_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export const validateSolverPayload = (value: unknown): SolverPayloadValidation => {
  if (!isRecord(value)) return { valid: false, status: 400, error: "invalid_request" };

  const question = typeof value.question === "string" ? value.question.trim() : "";
  if (value.imageData !== undefined && value.imageData !== null && typeof value.imageData !== "string") {
    return { valid: false, status: 400, error: "invalid_image" };
  }
  if (value.images !== undefined && (!Array.isArray(value.images) || value.images.some((item) => typeof item !== "string"))) {
    return { valid: false, status: 400, error: "invalid_image" };
  }
  const listed = Array.isArray(value.images) ? value.images as string[] : [];
  const legacy = typeof value.imageData === "string" && value.imageData ? [value.imageData] : [];
  const images = [...legacy, ...listed];
  if (images.length > MAX_SOLVER_IMAGES) return { valid: false, status: 400, error: "too_many_images" };
  if (images.reduce((sum, item) => sum + item.length, 0) > MAX_SOLVER_TOTAL_IMAGE_LENGTH) return { valid: false, status: 413, error: "invalid_or_large_image" };
  const imageData = images[0] ?? "";
  if (!question && !imageData) return { valid: false, status: 400, error: "question_required" };
  if (question.length > MAX_SOLVER_QUESTION_LENGTH) {
    return { valid: false, status: 400, error: "question_too_long" };
  }
  if (images.some((item) => item.length > MAX_SOLVER_IMAGE_DATA_LENGTH || !IMAGE_DATA_PATTERN.test(item))) {
    return { valid: false, status: 413, error: "invalid_or_large_image" };
  }

  return { valid: true, payload: { question, imageData, images } };
};