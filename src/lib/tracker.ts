// Mistake Notebook + Chapter Completion + Revision Cycle (localStorage)

export type Mistake = {
  id: string;
  question: string;
  userAnswer?: string;
  correctAnswer?: string;
  subject?: string;
  chapter?: string;
  type?: "mcq" | "cq" | "sq" | "other";
  createdAt: number;
  revisedAt?: number;
};

export type ChapterProgress = {
  id: string; // subject::chapter
  subject: string;
  chapter: string;
  basic: boolean;
  mcq: boolean;
  cq: boolean;
  sq: boolean;
  revision: boolean;
  mockTest: boolean;
  updatedAt: number;
};

export type RevisionItem = {
  id: string;
  topic: string;
  subject?: string;
  addedAt: number;
  nextDue: number; // ms epoch
  interval: 1 | 3 | 7 | 15 | 30;
};

const MISTAKE_KEY = "ssc_mistakes";
const CHAPTER_KEY = "ssc_chapters";
const REVISION_KEY = "ssc_revisions";

const read = <T,>(k: string, fb: T): T => {
  try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return fb; }
};
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

// Mistakes
export const getMistakes = (): Mistake[] => read<Mistake[]>(MISTAKE_KEY, []);
export const addMistake = (m: Omit<Mistake, "id" | "createdAt">) => {
  const list = getMistakes();
  list.unshift({ ...m, id: crypto.randomUUID(), createdAt: Date.now() });
  write(MISTAKE_KEY, list.slice(0, 500));
};
export const removeMistake = (id: string) =>
  write(MISTAKE_KEY, getMistakes().filter((m) => m.id !== id));
export const markMistakeRevised = (id: string) => {
  const list = getMistakes().map((m) => (m.id === id ? { ...m, revisedAt: Date.now() } : m));
  write(MISTAKE_KEY, list);
};

// Chapter progress
export const getChapters = (): ChapterProgress[] => read<ChapterProgress[]>(CHAPTER_KEY, []);
export const upsertChapter = (subject: string, chapter: string, patch: Partial<ChapterProgress>) => {
  const id = `${subject}::${chapter}`;
  const list = getChapters();
  const idx = list.findIndex((c) => c.id === id);
  const base: ChapterProgress = idx >= 0
    ? list[idx]
    : { id, subject, chapter, basic: false, mcq: false, cq: false, sq: false, revision: false, mockTest: false, updatedAt: Date.now() };
  const next = { ...base, ...patch, updatedAt: Date.now() };
  if (idx >= 0) list[idx] = next; else list.push(next);
  write(CHAPTER_KEY, list);
};
export const chapterPercent = (c: ChapterProgress) => {
  const keys: (keyof ChapterProgress)[] = ["basic", "mcq", "cq", "sq", "revision", "mockTest"];
  const done = keys.filter((k) => c[k] === true).length;
  return Math.round((done / keys.length) * 100);
};

// Revision Queue (1, 3, 7, 15, 30 day cycle)
export const getRevisions = (): RevisionItem[] => read<RevisionItem[]>(REVISION_KEY, []);
export const addRevision = (topic: string, subject?: string) => {
  const list = getRevisions();
  list.unshift({
    id: crypto.randomUUID(),
    topic, subject,
    addedAt: Date.now(),
    nextDue: Date.now() + 24 * 60 * 60 * 1000,
    interval: 1,
  });
  write(REVISION_KEY, list);
};
export const advanceRevision = (id: string) => {
  const next: Record<number, 1 | 3 | 7 | 15 | 30> = { 1: 3, 3: 7, 7: 15, 15: 30, 30: 30 };
  const list = getRevisions().map((r) =>
    r.id === id ? { ...r, interval: next[r.interval], nextDue: Date.now() + next[r.interval] * 24 * 60 * 60 * 1000 } : r
  );
  write(REVISION_KEY, list);
};
export const removeRevision = (id: string) =>
  write(REVISION_KEY, getRevisions().filter((r) => r.id !== id));
export const dueRevisions = () => getRevisions().filter((r) => r.nextDue <= Date.now());
