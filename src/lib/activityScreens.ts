/**
 * App areas whose visits feed the student's AI activity memory.
 * The ids match `ACTIVITY_SCREEN_LABELS` on the server; private chats, profile,
 * payments and Admin screens are deliberately absent.
 */
const SCREEN_BY_PREFIX: Array<[string, string]> = [
  ["/solve-question", "question-solver"],
  ["/all-books", "all-books"],
  ["/book-options", "all-books"],
  ["/questions", "questions"],
  ["/test-paper", "test-paper"],
  ["/exam", "exam"],
  ["/model-tests", "model-tests"],
  ["/learning-lab/curriculum", "curriculum"],
  ["/learning-lab", "learning-lab"],
  ["/skills-hub", "skills"],
  ["/skills", "skills"],
  ["/skill", "skills"],
  ["/coder", "coder"],
  ["/language-learning", "language-learning"],
  ["/word-mining", "word-mining"],
  ["/application-writer", "application-writer"],
  ["/image-create", "image-create"],
  ["/notes", "notes"],
  ["/tracker", "tracker"],
  ["/certificates", "certificates"],
  ["/ranking", "ranking"],
  ["/ssc-reels", "reels"],
  ["/reels", "reels"],
  ["/music", "music"],
  ["/community", "community"],
  ["/freelancing", "freelancing"],
  ["/trading", "trading"],
  ["/dropshipping", "dropshipping"],
];

export const ACTIVITY_SCREEN_IDS = [...new Set(["ai-chat", ...SCREEN_BY_PREFIX.map(([, id]) => id)])];

/** The activity id for a path, or null when the screen must not be remembered. */
export function activityScreenForPath(pathname: string): string | null {
  if (pathname === "/chat" || pathname.startsWith("/chat/commands")) return "ai-chat";
  const match = SCREEN_BY_PREFIX.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return match ? match[1] : null;
}

/** Names shown to the student on the Memory screen. */
export const ACTIVITY_SCREEN_NAMES: Record<string, string> = {
  "ai-chat": "AI Chat", "question-solver": "প্রশ্ন সমাধান", "all-books": "সকল বই", "questions": "প্রশ্ন ও বই",
  "test-paper": "Test Paper", "exam": "Exam", "model-tests": "Model Test", "learning-lab": "3D Learning Lab",
  "curriculum": "Education Lab", "skills": "Skills", "coder": "Coding", "language-learning": "Language Learning",
  "word-mining": "Word Mining", "application-writer": "Application Writer", "image-create": "ছবি তৈরি", "notes": "Notes",
  "tracker": "Study Tracker", "certificates": "Certificates", "ranking": "Ranking", "reels": "Reels", "music": "Song",
  "community": "Community", "freelancing": "Freelancing", "trading": "Trading", "dropshipping": "Dropshipping",
};
