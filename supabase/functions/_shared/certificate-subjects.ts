export type CertificateType = "education" | "skill";

export const EDUCATION_CERTIFICATE_SUBJECTS = [
  "বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper", "গণিত", "উচ্চতর গণিত",
  "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়",
  "ইসলাম ও নৈতিক শিক্ষা", "হিন্দুধর্ম ও নৈতিক শিক্ষা", "হিসাববিজ্ঞান", "ফিন্যান্স ও ব্যাংকিং",
  "ব্যবসায় উদ্যোগ", "ভূগোল ও পরিবেশ", "ইতিহাস ও বিশ্বসভ্যতা", "পৌরনীতি ও নাগরিকতা", "অর্থনীতি", "কৃষিশিক্ষা",
];

/** Class-aware certificate subjects: SSC-only papers never appear in primary classes. */
const PRIMARY_SUBJECTS = ["বাংলা", "English", "গণিত", "প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "ধর্ম ও নৈতিক শিক্ষা"];
const LOWER_SECONDARY_SUBJECTS = ["বাংলা", "English", "গণিত", "বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "ধর্ম ও নৈতিক শিক্ষা", "কৃষিশিক্ষা", "গার্হস্থ্য বিজ্ঞান"];
const MADRASA_PRIMARY_SUBJECTS = ["বাংলা", "English", "গণিত", "প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "কুরআন মাজিদ ও তাজভিদ", "আকাইদ ও ফিকহ", "আরবি"];
const MADRASA_LOWER_SECONDARY_SUBJECTS = ["বাংলা", "English", "গণিত", "বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "কুরআন মাজিদ ও তাজভিদ", "হাদিস শরিফ", "আকাইদ ও ফিকহ", "আরবি ১ম পত্র", "আরবি ২য় পত্র"];
const SCHOOL_SSC_SUBJECTS = [...EDUCATION_CERTIFICATE_SUBJECTS];
const MADRASA_SSC_SUBJECTS = ["বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper", "গণিত", "বিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়", "কুরআন মাজিদ ও তাজভিদ", "হাদিস শরিফ", "আকাইদ ও ফিকহ", "আরবি ১ম পত্র", "আরবি ২য় পত্র"];

export function getEducationCertificateSubjects(studentClass: unknown, educationType: unknown): string[] {
  const parsedClass = typeof studentClass === "string" && /^\d+$/.test(studentClass) ? Number(studentClass) : studentClass;
  if (typeof parsedClass !== "number" || !Number.isInteger(parsedClass) || parsedClass < 1 || parsedClass > 10) return [];
  if (educationType !== "school" && educationType !== "madrasa") return [];
  if (parsedClass <= 2) {
    const subjects = educationType === "madrasa" ? MADRASA_PRIMARY_SUBJECTS : PRIMARY_SUBJECTS;
    return subjects.filter((subject) => !["প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়"].includes(subject));
  }
  if (parsedClass <= 5) return educationType === "madrasa" ? MADRASA_PRIMARY_SUBJECTS : PRIMARY_SUBJECTS;
  if (parsedClass <= 8) return educationType === "madrasa" ? MADRASA_LOWER_SECONDARY_SUBJECTS : LOWER_SECONDARY_SUBJECTS;
  return educationType === "madrasa" ? MADRASA_SSC_SUBJECTS : SCHOOL_SSC_SUBJECTS;
}

export const SKILL_CERTIFICATE_GROUPS: Array<{ category: string; skills: string[] }> = [
  { category: "Coding & AI", skills: ["Vibe Coding", "Web Development", "App Development", "Software Development", "AI Engineering", "AI Tools", "Prompt Engineering", "Programming", "Python", "JavaScript", "HTML & CSS", "React Development", "WordPress", "Data Analysis", "Cybersecurity Fundamentals", "Mobile App Development", "Game Development", "Data Science", "Robotics & IoT"] },
  { category: "Design & Media", skills: ["Video Editing", "Graphics Design", "UI/UX Design", "Motion Graphics", "Content Creation", "YouTube Automation", "3D Design & Animation", "Photography", "Audio Production"] },
  { category: "Marketing & Business", skills: ["Affiliate Marketing", "Online Marketing", "Digital Marketing", "Social Media Marketing", "SEO", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "Email Marketing", "Copywriting", "Freelancing", "E-commerce"] },
  { category: "Communication & Professional Skills", skills: ["English Speaking", "Office & Productivity"] },
];

export const isCertificateSubjectAllowed = (
  type: CertificateType,
  subject: string,
  studentClass?: unknown,
  educationType?: unknown,
): boolean => {
  const requestedSubject = subject.trim();
  if (type === "education") return getEducationCertificateSubjects(studentClass, educationType).includes(requestedSubject);
  return SKILL_CERTIFICATE_GROUPS.some((group) => group.skills.some((allowedSkill) => allowedSkill === requestedSubject));
};

export const certificateTypeLabel = (type: CertificateType) => (type === "education" ? "Educational Certificate" : "Skill Certificate");