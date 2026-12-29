import { parseStudentClass, type StudentClass } from "@/lib/studentClass";
import madeEasyLogo from "@/assets/guide-brands/made-easy.svg";
import panjereeLogo from "@/assets/guide-brands/panjeree.svg";
import lectureLogo from "@/assets/guide-brands/lecture.svg";
import anupamLogo from "@/assets/guide-brands/anupam.svg";

export type GuideCompany = {
  id: string;
  name: string;
  mark: string;
  logo: string;
};

/** Guide publishers offered for Class 1–9; Class 10 keeps the board Test Paper. */
export const GUIDE_COMPANIES: readonly GuideCompany[] = [
  { id: "made-easy", name: "Made Easy", mark: "ME", logo: madeEasyLogo },
  { id: "panjeree", name: "Panjeree", mark: "P", logo: panjereeLogo },
  { id: "lecture", name: "Lecture", mark: "L", logo: lectureLogo },
  { id: "anupam", name: "Anupam", mark: "A", logo: anupamLogo },
];

export function isGuideClass(value: unknown): value is StudentClass {
  const studentClass = parseStudentClass(value);
  return studentClass !== null && studentClass <= 10;
}

export function getGuideCompany(id: string | null | undefined): GuideCompany | null {
  return GUIDE_COMPANIES.find((company) => company.id === id) ?? null;
}

/** The guide name is context for independent AI study help, never a copied publisher text. */
export function guideChatPath(companyName: string, subject: string): string {
  return `/chat?mode=basic&subject=${encodeURIComponent(subject)}&guide=${encodeURIComponent(companyName)}`;
}
