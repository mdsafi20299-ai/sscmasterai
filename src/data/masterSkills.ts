import type { SkillDefinition } from "@/data/skillRegistry";

export const MASTER_SKILL_ENTRIES = [
  { title: "Vibe Coding", skillId: "vibe-coding-mastery", certificateSubject: "Vibe Coding", category: "Coding, Tech & AI", icon: "⌨️" },
  { title: "Web Development", skillId: "web-development", certificateSubject: "Web Development", category: "Coding, Tech & AI", icon: "🌐" },
  { title: "Python & AI Programming", skillId: "python-programming", certificateSubject: "Python", category: "Coding, Tech & AI", icon: "🐍" },
  { title: "Prompt Engineering & Generative AI Tools", skillId: "prompt-engineering", certificateSubject: "Prompt Engineering", category: "Coding, Tech & AI", icon: "✍️" },
  { title: "Cybersecurity & Cyber Safety", skillId: "cyber-safety", certificateSubject: "Cybersecurity Fundamentals", category: "Coding, Tech & AI", icon: "🛡️" },
  { title: "Video Editing", skillId: "video-editing", certificateSubject: "Video Editing", category: "Creative Media & Video", icon: "🎬" },
  { title: "Graphics Design & Social Media Creatives", skillId: "graphic-design", certificateSubject: "Graphics Design", category: "Creative Media & Video", icon: "🎨" },
  { title: "UI/UX Design & Mobile App Prototyping", skillId: "ui-ux-design", certificateSubject: "UI/UX Design", category: "Creative Media & Video", icon: "📱" },
  { title: "Motion Graphics & 2D Animation", skillId: "motion-graphics", certificateSubject: "Motion Graphics", category: "Creative Media & Video", icon: "✨" },
  { title: "Digital Marketing & SEO", skillId: "complete-online-marketing-mastery", certificateSubject: "Online Marketing", category: "Digital Marketing & Freelancing", icon: "📈" },
  { title: "Affiliate Marketing", skillId: "affiliate-marketing-professional-mastery", certificateSubject: "Affiliate Marketing", category: "Digital Marketing & Freelancing", icon: "🔗" },
  { title: "Social Media Marketing", skillId: "social-media-marketing", certificateSubject: "Social Media Marketing", category: "Digital Marketing & Freelancing", icon: "📣" },
  { title: "Freelancing & Marketplace Mastery", skillId: "freelancing", certificateSubject: "Freelancing", category: "Digital Marketing & Freelancing", icon: "💼" },
  { title: "Content Creation & Script Writing", skillId: "content-creation", certificateSubject: "Content Creation", category: "Digital Marketing & Freelancing", icon: "📝" },
  { title: "E-commerce & F-commerce Business", skillId: "e-commerce", certificateSubject: "E-commerce", category: "Business & Professional", icon: "🛍️" },
  { title: "English Speaking & Business Communication", skillId: "english-speaking", certificateSubject: "English Speaking", category: "Business & Professional", icon: "🗣️" },
  { title: "Data Analysis & Excel/Google Sheets", skillId: "data-analysis", certificateSubject: "Data Analysis", category: "Business & Professional", icon: "📊" },
  { title: "Mobile App Development", skillId: "mobile-app-development", certificateSubject: "Mobile App Development", category: "Business & Professional", icon: "📲" },
] as const;

export type MasterSkillCard = (typeof MASTER_SKILL_ENTRIES)[number] & { skill: SkillDefinition };

export const resolveMasterSkills = (catalog: readonly SkillDefinition[]): MasterSkillCard[] =>
  MASTER_SKILL_ENTRIES.flatMap((entry) => {
    const skill = catalog.find((item) => item.id === entry.skillId);
    return skill ? [{ ...entry, skill }] : [];
  });

export const getMasterSkillProgress = (lessonIds: readonly string[], completedLessonIds: readonly string[] | null | undefined) => {
  const validLessons = new Set(lessonIds);
  const completed = new Set((completedLessonIds ?? []).filter((id) => validLessons.has(id))).size;
  const total = lessonIds.length;
  return { completed, total, percentage: total ? Math.round((completed / total) * 100) : 0 };
};

export const getMasterSkillCertificatePath = (skillId: string) => {
  const entry = MASTER_SKILL_ENTRIES.find((item) => item.skillId === skillId);
  if (!entry) return null;
  const params = new URLSearchParams({ type: "skill", subject: entry.certificateSubject, q: entry.certificateSubject });
  return `/certificates/exam?${params.toString()}`;
};