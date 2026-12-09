export type QuestionType = "mcq" | "cq" | "sq";

export type MultipleChoiceQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type DescriptiveQuestion = {
  type: "cq" | "sq";
  question: string;
  modelAnswer: string;
  explanation: string;
};

export type GeneratedQuestion = MultipleChoiceQuestion | DescriptiveQuestion;

export const normalizeQuestionText = (question: string): string =>
  question.normalize("NFKC").toLocaleLowerCase().replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim();

export const areQuestionDuplicates = (left: string, right: string): boolean => {
  const normalizedLeft = normalizeQuestionText(left);
  const normalizedRight = normalizeQuestionText(right);
  if (!normalizedLeft || !normalizedRight) return false;
  if (normalizedLeft === normalizedRight) return true;

  const leftWords = new Set(normalizedLeft.split(" ").filter((word) => word.length > 1));
  const rightWords = new Set(normalizedRight.split(" ").filter((word) => word.length > 1));
  const smallestSize = Math.min(leftWords.size, rightWords.size);
  if (smallestSize < 5) return false;
  const sharedWords = [...leftWords].filter((word) => rightWords.has(word)).length;
  return sharedWords / smallestSize >= 0.82;
};

export const filterFreshQuestions = <T extends { question: string }>(
  candidates: readonly T[],
  existingQuestions: readonly string[],
): T[] => {
  const seen = [...existingQuestions];
  const fresh: T[] = [];
  for (const candidate of candidates) {
    if (seen.some((question) => areQuestionDuplicates(candidate.question, question))) continue;
    fresh.push(candidate);
    seen.push(candidate.question);
  }
  return fresh;
};

export const parseGeneratedQuestions = (raw: string, type: QuestionType, count: number): GeneratedQuestion[] => {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("invalid_question_json");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new Error("invalid_question_json");
  }
  if (!Array.isArray(parsed)) throw new Error("invalid_question_json");

  const questions: GeneratedQuestion[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (typeof row.question !== "string" || row.question.trim().length === 0 || row.question.length > 3000) continue;
    if (typeof row.explanation !== "string" || row.explanation.length > 5000) continue;

    if (type === "mcq") {
      if (!Array.isArray(row.options) || row.options.length !== 4 || !row.options.every((option) => typeof option === "string" && option.trim().length > 0 && option.length <= 1000)) continue;
      if (!Number.isInteger(row.correctIndex) || (row.correctIndex as number) < 0 || (row.correctIndex as number) > 3) continue;
      questions.push({
        question: row.question.trim(),
        options: row.options.map((option) => (option as string).trim()),
        correctIndex: row.correctIndex as number,
        explanation: row.explanation.trim(),
      });
      continue;
    }

    if (typeof row.modelAnswer !== "string" || row.modelAnswer.trim().length === 0 || row.modelAnswer.length > 8000) continue;
    questions.push({ type, question: row.question.trim(), modelAnswer: row.modelAnswer.trim(), explanation: row.explanation.trim() });
  }

  if (questions.length < count) throw new Error("insufficient_valid_questions");
  return questions.slice(0, count);
};

export const createQuestionFingerprint = async (input: {
  question: string;
  subject: string;
  chapter?: string;
  topic?: string;
  type: QuestionType;
}): Promise<string> => {
  const payload = JSON.stringify([
    input.subject.trim().toLocaleLowerCase(),
    input.chapter?.trim().toLocaleLowerCase() ?? "",
    input.topic?.trim().toLocaleLowerCase() ?? "",
    input.type,
    normalizeQuestionText(input.question),
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};