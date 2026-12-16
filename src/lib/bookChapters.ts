import { chapters as syllabusChapters } from "@/data/sscData";
import { EDUCATION_SIMULATIONS, type SimulationTopic } from "@/data/educationSimulations";

/** Bengali nukta letters (য়, ড়, ঢ়) are stored both composed and decomposed; compare titles in one form. */
export const sameTitle = (a: string, b: string) => a.normalize("NFC") === b.normalize("NFC");

export type BookChapter = { id: string; title: string; topics: string[]; lessonText: string | null };
export type BookChapterSource = "published" | "syllabus" | "none";
export type SectionRow = { id: string; parent_id: string | null; title: string; section_type: string; sort_order: number; lesson_text: string | null };

/** NCTB 2026 book title → in-app SSC syllabus chapter list key (Class 9–10 only). */
const SYLLABUS_KEY_BY_TITLE: Record<string, string> = {
  "বাংলা সাহিত্য": "bangla1",
  "বাংলা ভাষার ব্যাকরণ ও নির্মিতি": "bangla2",
  "English For Today": "english1",
  "English Grammar and Composition": "english2",
  "গণিত": "math",
  "তথ্য ও যোগাযোগ প্রযুক্তি": "ict",
  "পদার্থবিজ্ঞান": "physics",
  "রসায়ন": "chemistry",
  "জীববিজ্ঞান": "biology",
  "উচ্চতর গণিত": "highermath",
  "ইসলাম শিক্ষা": "islam",
  "বাংলাদেশ ও বিশ্বপরিচয়": "bgstudies",
  "কৃষিশিক্ষা": "agriculture",
  "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা": "history",
  "পৌরনীতি ও নাগরিকতা": "civics",
  "ভূগোল ও পরিবেশ": "geography",
  "হিসাববিজ্ঞান": "accounting",
  "ফিন্যান্স ও ব্যাংকিং": "finance",
  "ব্যবসায় উদ্যোগ": "business",
};

/**
 * Chapters for a book: published + verified sections win; otherwise the in-app
 * SSC syllabus guide is used only for School Class 9–10. Topics come from sections
 * whose parent is the chapter.
 */
export function resolveBookChapters(bookTitle: string, studentClass: number | null | undefined, sections: SectionRow[], educationType: string | null | undefined = "school"): { chapters: BookChapter[]; source: BookChapterSource } {
  const published = sections.filter((section) => section.section_type === "chapter").sort((a, b) => a.sort_order - b.sort_order);
  if (published.length > 0) {
    return {
      source: "published",
      chapters: published.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        lessonText: chapter.lesson_text,
        topics: sections.filter((section) => section.parent_id === chapter.id).sort((a, b) => a.sort_order - b.sort_order).map((section) => section.title),
      })),
    };
  }
  const key = Object.entries(SYLLABUS_KEY_BY_TITLE).find(([title]) => sameTitle(title, bookTitle))?.[1];
  // The built-in guide is the School SSC syllabus, so Madrasa books never borrow its chapters.
  const list = key && educationType !== "madrasa" && (studentClass === 9 || studentClass === 10) ? syllabusChapters[key] ?? [] : [];
  if (list.length === 0) return { chapters: [], source: "none" };
  return { source: "syllabus", chapters: list.map((title, index) => ({ id: `syllabus-${key}-${index}`, title, topics: [], lessonText: null })) };
}

/** 3D Lab subject → textbook titles that show its models. */
const LAB_BOOKS_BY_SUBJECT: Record<string, string[]> = {
  Physics: ["পদার্থবিজ্ঞান", "বিজ্ঞান"],
  Chemistry: ["রসায়ন", "বিজ্ঞান"],
  Biology: ["জীববিজ্ঞান", "বিজ্ঞান"],
  Mathematics: ["গণিত", "উচ্চতর গণিত"],
  Geography: ["ভূগোল ও পরিবেশ", "বাংলাদেশ ও বিশ্বপরিচয়"],
};

export const LAB_SUBJECT_TITLES: Record<string, string> = { Physics: "পদার্থবিজ্ঞান", Chemistry: "রসায়ন", Biology: "জীববিজ্ঞান", Mathematics: "গণিত", Geography: "ভূগোল ও পরিবেশ" };

export function simulationsForBook(bookTitle: string): SimulationTopic[] {
  return EDUCATION_SIMULATIONS.filter((item) => (LAB_BOOKS_BY_SUBJECT[item.subject] ?? []).some((title) => sameTitle(title, bookTitle)));
}
