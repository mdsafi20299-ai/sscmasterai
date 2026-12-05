export const STUDENT_CLASSES = [6, 7, 8, 9, 10] as const;
export type StudentClass = typeof STUDENT_CLASSES[number];
export const parseStudentClass = (value: unknown): StudentClass | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const number = Number(value);
  return STUDENT_CLASSES.find((item) => item === number) ?? null;
};
export const parseStudentRoll = (value: unknown): number | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim().replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 && number <= 2147483647 ? number : null;
};