import { parseEducationType } from "./student-learning.ts";

/** Education certificate questions use the same saved Class and School/Madrasa scope as study content. */
export function canStartCertificateExam(type: unknown, studentClass: unknown, educationType: unknown, studentGroup?: unknown): boolean {
  if (type === "skill") return true;
  const parsedClass = typeof studentClass === "string" && /^\d+$/.test(studentClass) ? Number(studentClass) : studentClass;
  const hasValidClass = typeof parsedClass === "number" && Number.isInteger(parsedClass) && parsedClass >= 1 && parsedClass <= 10;
  if (type !== "education" || !hasValidClass || parseEducationType(educationType) === null) return false;
  if (parsedClass >= 9 && educationType === "school") return studentGroup === "science" || studentGroup === "arts" || studentGroup === "commerce";
  return true;
}