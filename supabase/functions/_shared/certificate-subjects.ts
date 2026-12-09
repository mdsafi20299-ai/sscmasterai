export type CertificateType = "education" | "skill";

export const EDUCATION_CERTIFICATE_SUBJECTS = [
  "বাংলা ১ম পত্র", "বাংলা ২য় পত্র", "English 1st Paper", "English 2nd Paper", "গণিত", "উচ্চতর গণিত",
  "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি (ICT)", "বাংলাদেশ ও বিশ্বপরিচয়",
  "ইসলাম ও নৈতিক শিক্ষা", "হিন্দুধর্ম ও নৈতিক শিক্ষা", "হিসাববিজ্ঞান", "ফিন্যান্স ও ব্যাংকিং",
  "ব্যবসায় উদ্যোগ", "ভূগোল ও পরিবেশ", "ইতিহাস ও বিশ্বসভ্যতা", "পৌরনীতি ও নাগরিকতা", "অর্থনীতি", "কৃষিশিক্ষা",
];

export const SKILL_CERTIFICATE_GROUPS: Array<{ category: string; skills: string[] }> = [
  { category: "Coding & AI", skills: ["Vibe Coding", "Web Development", "App Development", "Software Development", "AI Engineering", "AI Tools", "Prompt Engineering", "Programming", "Python", "JavaScript", "HTML & CSS", "React Development", "WordPress", "Data Analysis", "Cybersecurity Fundamentals", "Mobile App Development", "Game Development", "Data Science", "Robotics & IoT"] },
  { category: "Design & Media", skills: ["Video Editing", "Graphics Design", "UI/UX Design", "Motion Graphics", "Content Creation", "YouTube Automation", "3D Design & Animation", "Photography", "Audio Production"] },
  { category: "Marketing & Business", skills: ["Affiliate Marketing", "Online Marketing", "Digital Marketing", "Social Media Marketing", "SEO", "Facebook Marketing", "Instagram Marketing", "TikTok Marketing", "Email Marketing", "Copywriting", "Freelancing", "E-commerce"] },
  { category: "Communication & Professional Skills", skills: ["English Speaking", "Office & Productivity"] },
];

export const isCertificateSubjectAllowed = (type: CertificateType, subject: string): boolean => {
  const requestedSubject = subject.trim();
  if (type === "education") {
    return EDUCATION_CERTIFICATE_SUBJECTS.some((allowedSubject) => allowedSubject === requestedSubject);
  }
  return SKILL_CERTIFICATE_GROUPS.some((group) => group.skills.some((allowedSkill) => allowedSkill === requestedSubject));
};

export const certificateTypeLabel = (type: CertificateType) => (type === "education" ? "Educational Certificate" : "Skill Certificate");