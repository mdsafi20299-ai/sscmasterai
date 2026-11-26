// LocalStorage based exam history, saved questions, favorites, goals, notifications

export type ExamRecord = {
  id: string;
  subject: string;
  chapter?: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  percent: number;
  durationSec: number;
  takenAt: number; // ms epoch
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    userIndex: number;
    explanation: string;
  }[];
};

const EXAM_KEY = "ssc_exam_history";
const SAVED_KEY = "ssc_saved_questions";
const FAV_KEY = "ssc_favorite_questions";
const GOAL_KEY = "ssc_user_goal";
const NOTIF_KEY = "ssc_notif_enabled";

export type SavedItem = {
  id: string;
  question: string;
  answer?: string;
  subject?: string;
  savedAt: number;
};

const read = <T,>(k: string, fb: T): T => {
  try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return fb; }
};
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

export const getExamHistory = (): ExamRecord[] => read<ExamRecord[]>(EXAM_KEY, []);
export const saveExamRecord = (r: ExamRecord) => {
  const list = getExamHistory();
  list.unshift(r);
  write(EXAM_KEY, list.slice(0, 100));
};
export const clearExamHistory = () => write(EXAM_KEY, []);

export const getSaved = (): SavedItem[] => read<SavedItem[]>(SAVED_KEY, []);
export const addSaved = (item: SavedItem) => {
  const list = getSaved();
  if (!list.find(i => i.id === item.id)) {
    list.unshift(item);
    write(SAVED_KEY, list);
  }
};
export const removeSaved = (id: string) => write(SAVED_KEY, getSaved().filter(i => i.id !== id));

export const getFavorites = (): SavedItem[] => read<SavedItem[]>(FAV_KEY, []);
export const addFavorite = (item: SavedItem) => {
  const list = getFavorites();
  if (!list.find(i => i.id === item.id)) {
    list.unshift(item);
    write(FAV_KEY, list);
  }
};
export const removeFavorite = (id: string) => write(FAV_KEY, getFavorites().filter(i => i.id !== id));

export type Goal = { dailyMinutes: number; targetGpa: number; weeklyTests: number };
export const getGoal = (): Goal => read<Goal>(GOAL_KEY, { dailyMinutes: 60, targetGpa: 5, weeklyTests: 5 });
export const setGoal = (g: Goal) => write(GOAL_KEY, g);

export const getNotif = (): boolean => read<boolean>(NOTIF_KEY, true);
export const setNotif = (v: boolean) => write(NOTIF_KEY, v);
