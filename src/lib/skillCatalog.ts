import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  createSkillDefinition,
  getSkillById,
  SKILL_REGISTRY,
  type SkillDefinition,
  type SkillDefinitionInput,
  type SkillLevel,
  type SkillLesson,
  type SkillLessonResource,
  type SkillQuiz,
  type SkillWorkspaceProfile,
  type WorkspaceKind,
} from "@/data/skillRegistry";

type SkillCatalogRow = Pick<Database["public"]["Tables"]["skill_catalog"]["Row"],
  "skill_id" | "name" | "category" | "category_key" | "icon" | "description" | "learning_level" | "workspace_kind" | "workspace_label" | "workspace_profile" | "lessons" | "practice_tasks"
>;
const WORKSPACE_KINDS: WorkspaceKind[] = ["code", "design", "content", "finance", "cyber", "media", "research", "prompt", "planner"];
const SKILL_LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced"];
const isRecord = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: Json | undefined): string => typeof value === "string" ? value : "";
const stringArray = (value: Json | undefined): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const quizFromJson = (value: Json | undefined): SkillQuiz | null => {
  if (!value || !isRecord(value) || !Array.isArray(value.options)) return null;
  const options = value.options.filter((item): item is string => typeof item === "string");
  const answerIndex = value.answerIndex;
  if (typeof value.question !== "string" || typeof answerIndex !== "number" || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= options.length || typeof value.explanation !== "string") return null;
  return { question: value.question, options, answerIndex, explanation: value.explanation };
};

export const lessonResourcesFromJson = (value: Json | undefined): SkillLessonResource[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): SkillLessonResource[] => {
    if (!isRecord(item)) return [];
    const label = text(item.label).trim();
    const url = text(item.url).trim();
    const kind = item.kind;
    try {
      if (label.length < 2 || label.length > 120 || kind !== "video" && kind !== "article" || new URL(url).protocol !== "https:") return [];
    } catch {
      return [];
    }
    return [{ label, url, kind }];
  });
};

const lessonsFromJson = (value: Json, fallback: SkillLesson[]): SkillLesson[] => {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const parsed = value.flatMap((item): SkillLesson[] => {
    if (!isRecord(item) || !Array.isArray(item.objectives) || !Array.isArray(item.tools) || !Array.isArray(item.steps)) return [];
    const level = text(item.level);
    const quiz = quizFromJson(item.quiz);
    const objectives = stringArray(item.objectives);
    const tools = stringArray(item.tools);
    const steps = stringArray(item.steps);
    if (!text(item.id) || !SKILL_LEVELS.includes(level as SkillLevel) || !text(item.title) || !objectives.length || !steps.length || !quiz) return [];
    return [{
      id: text(item.id),
      level: level as SkillLevel,
      title: text(item.title),
      objectives,
      tools,
      steps,
      example: text(item.example),
      practice: text(item.practice),
      quiz,
      explanation: text(item.explanation) || undefined,
      aiHelpPrompt: text(item.aiHelpPrompt) || undefined,
      resources: lessonResourcesFromJson(item.resources),
    }];
  });
  return parsed.length === value.length ? parsed : fallback;
};

const workspaceProfileFromJson = (value: Json, fallback: SkillWorkspaceProfile): SkillWorkspaceProfile => {
  if (!isRecord(value)) return fallback;
  const tools = stringArray(value.tools);
  const checklist = stringArray(value.checklist);
  const previewMode = value.previewMode === "html" || value.previewMode === "notes" ? value.previewMode : undefined;
  return {
    ...fallback,
    ...(text(value.label) ? { label: text(value.label) } : {}),
    ...(tools.length ? { tools } : {}),
    ...(text(value.primaryLabel) ? { primaryLabel: text(value.primaryLabel) } : {}),
    ...(text(value.secondaryLabel) ? { secondaryLabel: text(value.secondaryLabel) } : {}),
    ...(typeof value.primaryStarter === "string" ? { primaryStarter: value.primaryStarter } : {}),
    ...(typeof value.secondaryStarter === "string" ? { secondaryStarter: value.secondaryStarter } : {}),
    ...(checklist.length ? { checklist } : {}),
    ...(previewMode ? { previewMode } : {}),
    ...(text(value.exportExtension) ? { exportExtension: text(value.exportExtension).replace(/[^a-z0-9]/gi, "").slice(0, 8) } : {}),
    label: text(value.label) || fallback.label,
  };
};

export const skillFromCatalogRow = (row: SkillCatalogRow): SkillDefinition => {
  const fallback = getSkillById(row.skill_id);
  const workspaceKind = WORKSPACE_KINDS.includes(row.workspace_kind as WorkspaceKind)
    ? row.workspace_kind as WorkspaceKind
    : fallback?.workspaceKind ?? "planner";
  const fallbackProfile = fallback?.workspaceProfile ?? createSkillDefinition({
    name: row.name,
    category: row.category,
    categoryKey: row.category_key,
    icon: row.icon,
    workspaceKind,
  }).workspaceProfile;
  const workspaceProfile = workspaceProfileFromJson(row.workspace_profile, fallbackProfile);
  const baseLessons = fallback?.lessons ?? [];
  const input: SkillDefinitionInput = {
    name: row.name,
    category: row.category,
    categoryKey: row.category_key,
    icon: row.icon,
    introduction: row.description || fallback?.introduction,
    workspaceKind,
    workspaceLabel: row.workspace_label || fallback?.workspaceLabel,
    workspaceProfile,
    lessons: lessonsFromJson(row.lessons, baseLessons),
    practiceTasks: stringArray(row.practice_tasks).length ? stringArray(row.practice_tasks) : fallback?.practiceTasks ?? [],
    sources: fallback?.sources ?? ["Published Skill catalog"],
  };
  return createSkillDefinition(input);
};

export const mergeSkillCatalog = (registry: SkillDefinition[], dynamicSkills: SkillDefinition[], unpublishedIds: string[] = []) => {
  const unpublished = new Set(unpublishedIds);
  const managed = new Set(dynamicSkills.map((skill) => skill.id));
  return [
    ...registry.filter((skill) => !managed.has(skill.id) && !unpublished.has(skill.id)),
    ...dynamicSkills.filter((skill) => !unpublished.has(skill.id)),
  ];
};

let cachedCatalog: SkillDefinition[] | null = null;
let pendingCatalog: Promise<SkillDefinition[]> | null = null;

export const SKILL_CATALOG_EVENT = "ssc-skill-catalog-changed";

export const loadSkillCatalog = async (): Promise<SkillDefinition[]> => {
  if (cachedCatalog) return cachedCatalog;
  if (pendingCatalog) return pendingCatalog;
  pendingCatalog = (async () => {
    const [hiddenResult, catalogResult] = await Promise.all([
      supabase.rpc("get_unpublished_skill_catalog_ids"),
      supabase.from("skill_catalog").select("skill_id,name,category,category_key,icon,description,learning_level,workspace_kind,workspace_label,workspace_profile,lessons,practice_tasks").eq("published", true).order("name"),
    ]);
    if (hiddenResult.error) throw hiddenResult.error;
    if (catalogResult.error) throw catalogResult.error;
    const dynamicSkills = (catalogResult.data ?? []).map(skillFromCatalogRow);
    cachedCatalog = mergeSkillCatalog(SKILL_REGISTRY, dynamicSkills, hiddenResult.data ?? []);
    return cachedCatalog;
  })();
  try {
    return await pendingCatalog;
  } finally {
    pendingCatalog = null;
  }
};

export const clearSkillCatalogCache = () => {
  cachedCatalog = null;
  pendingCatalog = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SKILL_CATALOG_EVENT));
};