export const MAX_SSC_AI_ANSWER_LENGTH = 20_000;

export type AnswerValidation =
  | { valid: true; answer: string }
  | { valid: false; reason: "question_required" | "answer_required" | "answer_too_long" };

/** Checks answer shape only; it does not claim to verify factual correctness. */
export function validateAnswer(question: string, answer: string): AnswerValidation {
  if (!question.trim()) return { valid: false, reason: "question_required" };
  const cleanedAnswer = answer.trim();
  if (!cleanedAnswer) return { valid: false, reason: "answer_required" };
  if (cleanedAnswer.length > MAX_SSC_AI_ANSWER_LENGTH) {
    return { valid: false, reason: "answer_too_long" };
  }
  return { valid: true, answer: cleanedAnswer };
}
