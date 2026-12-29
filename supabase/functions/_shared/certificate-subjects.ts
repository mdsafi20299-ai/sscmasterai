export type CertificateType = "education" | "skill";

export const EDUCATION_CERTIFICATE_SUBJECTS = [
  "বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper", "গণিত", "উচ্চতর গণিত",
  "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়",
  "ইসলাম ও নৈতিক শিক্ষা", "হিন্দুধর্ম ও নৈতিক শিক্ষা", "হিসাববিজ্ঞান", "ফিন্যান্স ও ব্যাংকিং",
  "ব্যবসায় উদ্যোগ", "ভূগোল ও পরিবেশ", "ইতিহাস ও বিশ্বসভ্যতা", "পৌরনীতি ও নাগরিকতা", "অর্থনীতি", "কৃষিশিক্ষা",
];

/** Class-by-class certificate subjects. SSC-only papers are excluded below Class 9. */
const PRIMARY_1_2 = ["বাংলা", "English", "গণিত", "ধর্ম ও নৈতিক শিক্ষা"];
const PRIMARY_3_5 = ["বাংলা", "English", "গণিত", "প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "ধর্ম ও নৈতিক শিক্ষা"];
const LOWER_6 = ["বাংলা", "English", "গণিত", "বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "ধর্ম ও নৈতিক শিক্ষা"];
const LOWER_7_8 = [...LOWER_6, "কৃষিশিক্ষা", "গার্হস্থ্য বিজ্ঞান"];
const MADRASA_1_2 = ["বাংলা", "English", "গণিত", "কুরআন শিক্ষা", "আরবি", "আকাইদ ও ফিকহ"];
const MADRASA_3_5 = ["বাংলা", "English", "গণিত", "প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "কুরআন শিক্ষা", "আরবি", "আকাইদ ও ফিকহ"];
const MADRASA_6_8 = ["বাংলা", "English", "গণিত", "বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "কুরআন মাজিদ ও তাজভিদ", "হাদিস শরিফ", "আকাইদ ও ফিকহ", "আরবি ১ম পত্র", "আরবি ২য় পত্র"];
const SCHOOL_SSC_COMMON = [
  "বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper",
  "গণিত", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়", "ধর্ম ও নৈতিক শিক্ষা",
];
const SCHOOL_GROUP_SUBJECTS: Record<string, string[]> = {
  science: ["উচ্চতর গণিত", "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান"],
  arts: ["ভূগোল ও পরিবেশ", "ইতিহাস ও বিশ্বসভ্যতা", "পৌরনীতি ও নাগরিকতা", "অর্থনীতি"],
  commerce: ["হিসাববিজ্ঞান", "ফিন্যান্স ও ব্যাংকিং", "ব্যবসায় উদ্যোগ"],
};
const MADRASA_SSC_SUBJECTS = ["বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper", "গণিত", "বিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়", "কুরআন মাজিদ ও তাজভিদ", "হাদিস শরিফ", "আকাইদ ও ফিকহ", "আরবি ১ম পত্র", "আরবি ২য় পত্র"];

const SCHOOL_SUBJECTS_BY_CLASS: Record<number, string[]> = {
  1: PRIMARY_1_2, 2: PRIMARY_1_2,
  3: PRIMARY_3_5, 4: PRIMARY_3_5, 5: PRIMARY_3_5,
  6: LOWER_6, 7: LOWER_7_8, 8: LOWER_7_8,
  9: SCHOOL_SSC_COMMON, 10: SCHOOL_SSC_COMMON,
};
const MADRASA_SUBJECTS_BY_CLASS: Record<number, string[]> = {
  1: MADRASA_1_2, 2: MADRASA_1_2,
  3: MADRASA_3_5, 4: MADRASA_3_5, 5: MADRASA_3_5,
  6: MADRASA_6_8, 7: MADRASA_6_8, 8: MADRASA_6_8,
  9: MADRASA_SSC_SUBJECTS, 10: MADRASA_SSC_SUBJECTS,
};

export function getEducationCertificateSubjects(studentClass: unknown, educationType: unknown, studentGroup?: unknown): string[] {
  const parsedClass = typeof studentClass === "string" && /^\d+$/.test(studentClass) ? Number(studentClass) : studentClass;
  if (typeof parsedClass !== "number" || !Number.isInteger(parsedClass) || parsedClass < 1 || parsedClass > 10) return [];
  if (educationType === "school") {
    const common = SCHOOL_SUBJECTS_BY_CLASS[parsedClass] ?? [];
    if (parsedClass >= 9) {
      const groupSubjects = typeof studentGroup === "string" ? SCHOOL_GROUP_SUBJECTS[studentGroup] : undefined;
      return groupSubjects ? [...common, ...groupSubjects] : [];
    }
    return [...common];
  }
  if (educationType === "madrasa") return [...(MADRASA_SUBJECTS_BY_CLASS[parsedClass] ?? [])];
  return [];
}

export const SKILL_CERTIFICATE_GROUPS: Array<{ category: string; skills: string[] }> = [
  { category: "Coding & AI", skills: ["Vibe Coding", "Web Development", "App Development", "Software Development", "AI Engineering", "AI Tools", "Prompt Engineering", "Programming", "Python", "JavaScript", "HTML & CSS", "React Development", "WordPress", "Data Analysis", "Cybersecurity Fundamentals", "Mobile App Development", "Game Development", "Data Science", "Robotics & IoT"] },
  { category: "Design & Media", skills: ["Video Editing", "Graphics Design", "UI/UX Design", "Motion Graphics", "Content Creation", "YouTube Automation", "3D Design & Animation", "Photography", "Audio Production"] },
  { category: "Marketing & Business", skills: ["Affiliate Marketing", "Online Marketing", "Digital Marketing", "Social Media Marketing", "SEO", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "Email Marketing", "Copywriting", "Freelancing", "E-commerce"] },
  { category: "Communication & Professional Skills", skills: ["English Speaking", "Office & Productivity"] },
  "Programming Languages",
  "Database Development",
  "API Development",
];

export const isCertificateSubjectAllowed = (
  type: CertificateType,
  subject: string,
  studentClass?: unknown,
  educationType?: unknown,
  studentGroup?: unknown,
): boolean => {
  const requestedSubject = subject.trim();
  if (type === "education") return getEducationCertificateSubjects(studentClass, educationType, studentGroup).includes(requestedSubject);
  return SKILL_CERTIFICATE_GROUPS.some((group) => group.skills.some((allowedSkill) => allowedSkill === requestedSubject));
};

export const certificateTypeLabel = (type: CertificateType) => (type === "education" ? "Educational Certificate" : "Skill Certificate");