import {
  MAX_SOLVER_IMAGE_DATA_LENGTH,
  MAX_SOLVER_QUESTION_LENGTH,
  validateSolverPayload,
} from "../_shared/question-solver-validation.ts";

Deno.test("requires question text or an image", () => {
  const result = validateSolverPayload({ question: "   " });
  if (result.valid || result.status !== 400 || result.error !== "question_required") {
    throw new Error("Blank requests must be rejected.");
  }
});

Deno.test("accepts the 8,000-character question boundary and rejects the next character", () => {
  const atLimit = validateSolverPayload({ question: "x".repeat(MAX_SOLVER_QUESTION_LENGTH) });
  if (!atLimit.valid || atLimit.payload.question.length !== 8_000) {
    throw new Error("The 8,000-character boundary must be accepted.");
  }

  const overLimit = validateSolverPayload({ question: "x".repeat(MAX_SOLVER_QUESTION_LENGTH + 1) });
  if (overLimit.valid || overLimit.status !== 400 || overLimit.error !== "question_too_long") {
    throw new Error("Questions over 8,000 characters must be rejected.");
  }
});

Deno.test("accepts a supported image at the size limit and rejects an oversized image", () => {
  const prefix = "data:image/png;base64,";
  const atLimit = `${prefix}${"A".repeat(MAX_SOLVER_IMAGE_DATA_LENGTH - prefix.length)}`;
  if (atLimit.length !== MAX_SOLVER_IMAGE_DATA_LENGTH || !validateSolverPayload({ imageData: atLimit }).valid) {
    throw new Error("The image data size boundary must be accepted.");
  }

  const overLimit = validateSolverPayload({ imageData: `${atLimit}A` });
  if (overLimit.valid || overLimit.status !== 413 || overLimit.error !== "invalid_or_large_image") {
    throw new Error("Image data over the configured limit must be rejected.");
  }
});

Deno.test("accepts a supported image-only question", () => {
  const imageData = "data:image/png;base64,AAAA";
  const result = validateSolverPayload({ question: "", imageData });
  if (!result.valid || result.payload.imageData !== imageData) {
    throw new Error("A supported image can be submitted without text.");
  }
});

Deno.test("rejects image formats outside JPEG, PNG, and WebP", () => {
  const result = validateSolverPayload({ imageData: "data:image/gif;base64,AAAA" });
  if (result.valid || result.status !== 413 || result.error !== "invalid_or_large_image") {
    throw new Error("Unsupported image formats must be rejected.");
  }
});
Deno.test("accepts up to 10 photos and rejects an 11th", () => {
  const photo = "data:image/png;base64,AAAA";
  const ten = validateSolverPayload({ images: Array(10).fill(photo) });
  if (!ten.valid || ten.payload.images.length !== 10) throw new Error("10 photos should be accepted");
  const eleven = validateSolverPayload({ images: Array(11).fill(photo) });
  if (eleven.valid || eleven.error !== "too_many_images") throw new Error("11 photos should be rejected");
});
