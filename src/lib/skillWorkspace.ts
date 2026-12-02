import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type ProgressRow = Database["public"]["Tables"]["skill_progress"]["Row"];
type ProjectRow = Database["public"]["Tables"]["skill_projects"]["Row"];

export type LearningHistoryEntry = { lessonId: string; openedAt: string };
export type SkillProgressState = {
  completedLessonIds: string[];
  savedLessonIds: string[];
  quizScores: Record<string, number>;
  learningSeconds: number;
  lastLessonId: string | null;
  history: LearningHistoryEntry[];
};

export type SkillProjectDocument = {
  title: string;
  brief: string;
  content: string;
  secondaryContent: string;
  checklist: string[];
  settings: Record<string, string>;
  graphicsCanvas?: Json;
  videoStudio?: Json;
};

export type SavedSkillProject = Pick<ProjectRow, "id" | "title" | "project_data" | "updated_at" | "workspace_type">;

export const emptySkillProgress = (): SkillProgressState => ({
  completedLessonIds: [],
  savedLessonIds: [],
  quizScores: {},
  learningSeconds: 0,
  lastLessonId: null,
  history: [],
});

const stringsFrom = (value: string[] | null | undefined) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];

const quizScoresFrom = (value: Json): Record<string, number> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.entries(value).reduce<Record<string, number>>((scores, [key, score]) => {
    if (typeof score === "number" && Number.isFinite(score)) scores[key] = score;
    return scores;
  }, {});
};

export const isSkillCoursePassed = (lessonIds: string[], completedLessonIds: string[], quizScores: Json): boolean => {
  if (lessonIds.length === 0) return false;
  const scores = quizScoresFrom(quizScores);
  return lessonIds.every((lessonId) => completedLessonIds.includes(lessonId) && scores[lessonId] === 1);
};

const historyFrom = (value: Json): LearningHistoryEntry[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const lessonId = entry.lessonId;
    const openedAt = entry.openedAt;
    return typeof lessonId === "string" && typeof openedAt === "string" ? [{ lessonId, openedAt }] : [];
  });
};

export const progressFromRow = (row: ProgressRow | null): SkillProgressState => {
  if (!row) return emptySkillProgress();
  return {
    completedLessonIds: stringsFrom(row.completed_lesson_ids),
    savedLessonIds: stringsFrom(row.saved_lesson_ids),
    quizScores: quizScoresFrom(row.quiz_scores),
    learningSeconds: Math.max(0, row.learning_seconds),
    lastLessonId: row.last_lesson_id,
    history: historyFrom(row.learning_history),
  };
};

const toJson = (value: unknown): Json => JSON.parse(JSON.stringify(value)) as Json;

export const loadSkillProgress = async (userId: string, skillId: string): Promise<SkillProgressState> => {
  const { data, error } = await supabase
    .from("skill_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("skill_id", skillId)
    .maybeSingle();
  if (error) throw error;
  return progressFromRow(data);
};

export const saveSkillProgress = async (
  userId: string,
  skillId: string,
  progress: SkillProgressState,
  lastOpenedScreen: "learn" | "create",
) => {
  const { error } = await supabase.from("skill_progress").upsert({
    user_id: userId,
    skill_id: skillId,
    completed_lesson_ids: progress.completedLessonIds,
    saved_lesson_ids: progress.savedLessonIds,
    quiz_scores: toJson(progress.quizScores),
    learning_seconds: Math.max(0, Math.floor(progress.learningSeconds)),
    last_lesson_id: progress.lastLessonId,
    learning_history: toJson(progress.history.slice(-100)),
    last_opened_screen: lastOpenedScreen,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,skill_id" });
  if (error) throw error;
};

export const markSkillLastOpenedScreen = async (
  userId: string,
  skillId: string,
  screen: "learn" | "create",
) => {
  const { error } = await supabase.from("skill_progress").upsert({
    user_id: userId,
    skill_id: skillId,
    last_opened_screen: screen,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,skill_id" });
  if (error) throw error;
};

export const loadSkillProjects = async (userId: string, skillId: string): Promise<SavedSkillProject[]> => {
  const { data, error } = await supabase
    .from("skill_projects")
    .select("id,title,project_data,updated_at,workspace_type")
    .eq("user_id", userId)
    .eq("skill_id", skillId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
};

export const saveSkillProject = async (
  userId: string,
  skillId: string,
  workspaceType: string,
  projectId: string | null,
  document: SkillProjectDocument,
): Promise<SavedSkillProject> => {
  const projectData = toJson(document);
  const values = { title: document.title.trim() || "Untitled project", project_data: projectData, updated_at: new Date().toISOString() };
  if (projectId) {
    const { data, error } = await supabase
      .from("skill_projects")
      .update(values)
      .eq("id", projectId)
      .eq("user_id", userId)
      .select("id,title,project_data,updated_at,workspace_type")
      .single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase
    .from("skill_projects")
    .insert({
      ...values,
      user_id: userId,
      skill_id: skillId,
      workspace_type: workspaceType,
    })
    .select("id,title,project_data,updated_at,workspace_type")
    .single();
  if (error) throw error;
  return data;
};