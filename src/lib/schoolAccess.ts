import { parseEducationType, parseStudentClass } from "@/lib/studentClass";

export function canAccessBoardQuestions(value: unknown): boolean {
  return value === 9 || value === 10;
}

/** One class-and-board scope for every learner-facing book list, including MCP. */
export function schoolBookScope(profile: { student_class?: unknown; education_type?: unknown } | null | undefined) {
  const studentClass = parseStudentClass(profile?.student_class);
  const educationType = parseEducationType(profile?.education_type);
  if (!studentClass || !educationType) return null;
  return {
    studentClass,
    educationType,
    edition: 2026,
    medium: "bn",
  } as const;
}