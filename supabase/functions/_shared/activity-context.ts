/** App areas the AI may hear about; the keys match the client's screen catalogue. */
export const ACTIVITY_SCREEN_LABELS: Record<string, string> = {
  "ai-chat": "AI Chat",
  "question-solver": "AI Question Solver (photo questions)",
  "all-books": "Textbooks",
  "questions": "Questions and books",
  "test-paper": "Test Paper",
  "exam": "Exam practice",
  "model-tests": "Model Tests",
  "learning-lab": "3D Learning Lab",
  "curriculum": "Education Lab lessons",
  "skills": "Future Skills",
  "coder": "Coding",
  "language-learning": "Language Learning",
  "word-mining": "Word Mining (vocabulary)",
  "application-writer": "Application Writer",
  "image-create": "Image creation",
  "notes": "Notes",
  "tracker": "Study tracker",
  "certificates": "Certificates",
  "ranking": "Student Ranking",
  "reels": "Reels",
  "music": "Songs",
  "community": "Community",
  "freelancing": "Freelancing",
  "trading": "Trading lessons",
  "dropshipping": "Dropshipping lessons",
};

export type ActivityRow = { screen_id?: unknown; visits?: unknown; last_visited_at?: unknown };

/** A short, non-identifying hint of what the student has been using lately; unknown screens are dropped. */
export function buildActivityContext(rows: ActivityRow[] | null | undefined, limit = 6): string {
  const lines = (rows ?? []).flatMap((row) => {
    const label = typeof row.screen_id === "string" ? ACTIVITY_SCREEN_LABELS[row.screen_id] : undefined;
    const visits = typeof row.visits === "number" && Number.isFinite(row.visits) ? Math.max(1, Math.floor(row.visits)) : 1;
    return label ? [`${label} (${visits}×)`] : [];
  }).slice(0, limit);
  if (lines.length === 0) return "";
  return `Student's own recent app activity, most recent first (shared because their AI Memory is on): ${lines.join(", ")}. Use it only to guess what they are probably working on and to suggest a fitting next step; never recite this list unless they ask what you know about their activity.`;
}
