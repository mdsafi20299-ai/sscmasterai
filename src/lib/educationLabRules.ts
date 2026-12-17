import { simulationsForBook } from "@/lib/bookChapters";
import type { SimulationTopic } from "@/data/educationSimulations";

export type LabSubjectPath = "chapter-only" | "chapter-and-topic";

export function clampFractionNumerator(numerator: number, denominator: number) {
  return Math.max(0, Math.min(numerator, denominator));
}

const SUBJECT_CLASS: Record<SimulationTopic["id"], readonly [number, number]> = {
  counting: [1, 5],
  fractions: [3, 10],
  geometry: [1, 10],
  earth: [3, 10],
  orbit: [6, 10],
  atom: [6, 10],
  molecule: [6, 10],
  force: [6, 10],
  cell: [6, 10],
  "plant-cell": [6, 10],
};

/** Science and elective group books use chapter → topic; general subjects stop at chapter. */
export function labSubjectPath(title: string): LabSubjectPath {
  const normalized = title.normalize("NFC").toLocaleLowerCase();
  return /physics|chemistry|biology|higher\s*math|পদার্থ|রসায়ন|রসায়ন|জীববিজ্ঞান|উচ্চতর\s*গণিত|বিজ্ঞান/u.test(normalized)
    ? "chapter-and-topic"
    : "chapter-only";
}

/** Only the signed-in student's scoped book list is passed here; models are also class-banded. */
export function classScopedLabSimulations(bookTitle: string, studentClass: number | null | undefined) {
  if (!studentClass || studentClass < 1 || studentClass > 10) return [];
  return simulationsForBook(bookTitle).filter((simulation) => {
    const [minimum, maximum] = SUBJECT_CLASS[simulation.id];
    return studentClass >= minimum && studentClass <= maximum;
  });
}

export function mergeLabChapters(curriculumChapters: string[], modelChapters: string[]) {
  const merged = [...curriculumChapters];
  for (const chapter of modelChapters) {
    if (!merged.some((item) => item.normalize("NFC") === chapter.normalize("NFC"))) merged.push(chapter);
  }
  return merged;
}