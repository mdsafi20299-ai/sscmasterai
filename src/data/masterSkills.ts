import type { SkillDefinition } from "@/data/skillRegistry";

export const MASTER_SKILL_ENTRIES = [
  { title: "Graphics Design", skillId: "graphic-design", certificateSubject: "Graphics Design", category: "Creative Media & Design", icon: "🎨" },
  { title: "Video Editing", skillId: "video-editing", certificateSubject: "Video Editing", category: "Creative Media & Design", icon: "🎬" },
  { title: "Web Development", skillId: "web-development", certificateSubject: "Web Development", category: "Coding, Tech & AI", icon: "🌐" },
  { title: "App Development", skillId: "app-development", certificateSubject: "App Development", category: "Coding, Tech & AI", icon: "📱" },
  { title: "Software Development", skillId: "software-development", certificateSubject: "Software Development", category: "Coding, Tech & AI", icon: "💻" },
  { title: "AI Development", skillId: "ai-development", certificateSubject: "AI Engineering", category: "Coding, Tech & AI", icon: "🤖" },
  { title: "UI/UX Design", skillId: "ui-ux-design", certificateSubject: "UI/UX Design", category: "Creative Media & Design", icon: "🧩" },
  { title: "Game Development", skillId: "game-development", certificateSubject: "Game Development", category: "Coding, Tech & AI", icon: "🎮" },
  { title: "3D Design & Animation", skillId: "3d-design", certificateSubject: "3D Design & Animation", category: "Creative Media & Design", icon: "🧊" },
  { title: "Animation & Motion Graphics", skillId: "motion-graphics", certificateSubject: "Motion Graphics", category: "Creative Media & Design", icon: "✨" },
  { title: "Digital Marketing", skillId: "digital-marketing", certificateSubject: "Digital Marketing", category: "Digital Marketing & Freelancing", icon: "📈" },
  { title: "Content Creation", skillId: "content-creation", certificateSubject: "Content Creation", category: "Digital Marketing & Freelancing", icon: "📝" },
  { title: "Photography", skillId: "photography", certificateSubject: "Photography", category: "Creative Media & Design", icon: "📷" },
  { title: "Audio Production", skillId: "audio-production", certificateSubject: "Audio Production", category: "Creative Media & Design", icon: "🎧" },
  { title: "Cybersecurity Education", skillId: "cybersecurity-education", certificateSubject: "Cybersecurity Fundamentals", category: "Coding, Tech & AI", icon: "🛡️" },
  { title: "Data Science", skillId: "data-science", certificateSubject: "Data Science", category: "Coding, Tech & AI", icon: "📊" },
  { title: "Programming", skillId: "programming", certificateSubject: "Programming", category: "Coding, Tech & AI", icon: "⌨️" },
  { title: "Freelancing", skillId: "freelancing", certificateSubject: "Freelancing", category: "Digital Marketing & Freelancing", icon: "💼" },
  { title: "Office & Productivity", skillId: "productivity", certificateSubject: "Office & Productivity", category: "Business & Productivity", icon: "📋" },
  { title: "Robotics & IoT", skillId: "robotics", certificateSubject: "Robotics & IoT", category: "Coding, Tech & AI", icon: "🦾" },
  { title: "AI Tools", skillId: "ai-tools", certificateSubject: "AI Tools", category: "Coding, Tech & AI", icon: "🧰" },
  { title: "Vibe Coding", skillId: "vibe-coding-mastery", certificateSubject: "Vibe Coding", category: "Coding, Tech & AI", icon: "⚡" },
  { title: "Programming Languages", skillId: "programming-languages", certificateSubject: "Programming Languages", category: "Coding, Tech & AI", icon: "⌨️" },
  { title: "Database Development", skillId: "database-development", certificateSubject: "Database Development", category: "Coding, Tech & AI", icon: "🗄️" },
  { title: "API Development", skillId: "api-development", certificateSubject: "API Development", category: "Coding, Tech & AI", icon: "🔌" },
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