import { parseStudentClass, type StudentClass } from "@/lib/studentClass";

export type GuideCompany = {
  id: string;
  name: string;
  mark: string;
};

/** Guide publishers offered for Class 1–9; Class 10 keeps the board Test Paper. */
export const GUIDE_COMPANIES: readonly GuideCompany[] = [
  { id: "made-easy", name: "Made Easy", mark: "ME" },
  { id: "panjeree", name: "Panjeree", mark: "P" },
  { id: "lecture", name: "Lecture", mark: "L" },
  { id: "anupam", name: "Anupam", mark: "A" },
];

export function isGuideClass(value: unknown): value is StudentClass {
  const studentClass = parseStudentClass(value);
  return studentClass !== null && studentClass < 10;
}

export function getGuideCompany(id: string | null | undefined): GuideCompany | null {
  return GUIDE_COMPANIES.find((company) => company.id === id) ?? null;
}

/** The guide name is context for independent AI study help, never a copied publisher text. */
export function guideChatPath(companyName: string, subject: string): string {
  return `/chat?mode=basic&subject=${encodeURIComponent(subject)}&guide=${encodeURIComponent(companyName)}`;
}
