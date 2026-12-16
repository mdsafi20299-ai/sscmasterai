export const STUDENT_CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type StudentClass = typeof STUDENT_CLASSES[number];
export const parseStudentClass = (value: unknown): StudentClass | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const number = Number(value);
  return STUDENT_CLASSES.find((item) => item === number) ?? null;
};

export const EDUCATION_TYPES = ["school", "madrasa"] as const;
export type EducationType = typeof EDUCATION_TYPES[number];
/** Only an explicit saved choice counts; anything else is "not chosen yet". */
export const parseEducationType = (value: unknown): EducationType | null =>
  EDUCATION_TYPES.find((item) => item === value) ?? null;
/** Display fallback only; every book/content scope requires an explicit saved choice. */
export const effectiveEducationType = (value: unknown): EducationType => parseEducationType(value) ?? "school";
export const EDUCATION_TYPE_LABELS: Record<EducationType, string> = { school: "School", madrasa: "Madrasa" };

/** A registered student chooses their education system once, after account creation. */
export const needsEducationTypeSelection = (profile: { student_class?: unknown; education_type?: unknown } | null | undefined): StudentClass | null => {
  const studentClass = parseStudentClass(profile?.student_class);
  return studentClass && !parseEducationType(profile?.education_type) ? studentClass : null;
};

export const parseStudentRoll = (value: unknown): number | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim().replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 && number <= 2147483647 ? number : null;
};
