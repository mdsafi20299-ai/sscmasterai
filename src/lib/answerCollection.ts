import { supabase } from "@/integrations/supabase/client";

export type AnswerCollectionKind = "liked" | "saved" | "downloaded";
export const ANSWER_COLLECTION_KINDS: AnswerCollectionKind[] = ["liked", "saved", "downloaded"];

export type AnswerCollectionItem = {
  id: string;
  kind: AnswerCollectionKind;
  title: string;
  content: string;
  source: string | null;
  question: string | null;
  question_type: string | null;
  subject: string | null;
  created_at: string;
};

export type AnswerInput = { title: string; content: string; source?: string; question?: string; questionType?: string; subject?: string };

export type AnswerCollectionEvent = {
  id: string;
  actor_user_id: string | null;
  action: "added" | "removed";
  kind: AnswerCollectionKind;
  title: string;
  subject: string | null;
  question_type: string | null;
  created_at: string;
};

export type AnswerTimeRange = "all" | "today" | "7d" | "30d";
export type AnswerSort = "newest" | "oldest" | "az";
export type AnswerFilters = { range: AnswerTimeRange; type: string; subject: string; sort: AnswerSort };

export const parseAnswerFilters = (params: URLSearchParams): AnswerFilters => {
  const range = params.get("range");
  const sort = params.get("sort");
  return {
    range: range === "today" || range === "7d" || range === "30d" ? range : "all",
    type: params.get("type") || "all",
    subject: params.get("subject") || "all",
    sort: sort === "oldest" || sort === "az" ? sort : "newest",
  };
};

const RANGE_MS: Record<Exclude<AnswerTimeRange, "all" | "today">, number> = { "7d": 7 * 86400000, "30d": 30 * 86400000 };

/** Filters by time, question type and subject, then sorts; items without a type or subject count as "অন্যান্য" (other). */
export function filterAndSortAnswers<T extends Pick<AnswerCollectionItem, "title" | "created_at" | "question_type" | "subject">>(items: T[], filters: AnswerFilters, now = new Date()): T[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const shown = items.filter((item) => {
    const at = new Date(item.created_at).getTime();
    if (filters.range === "today" && at < startOfToday) return false;
    if ((filters.range === "7d" || filters.range === "30d") && at < now.getTime() - RANGE_MS[filters.range]) return false;
    if (filters.type !== "all" && (item.question_type || OTHER) !== filters.type) return false;
    if (filters.subject !== "all" && (item.subject || OTHER) !== filters.subject) return false;
    return true;
  });
  return shown.sort((a, b) => filters.sort === "az"
    ? a.title.localeCompare(b.title, "bn")
    : filters.sort === "oldest"
      ? new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      : new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export const OTHER = "অন্যান্য";
export const distinctValues = (values: Array<string | null>) =>
  Array.from(new Set(values.map((value) => value || OTHER))).sort((a, b) => a.localeCompare(b, "bn"));

export const parseAnswerCollectionKind = (value: string | null): AnswerCollectionKind =>
  value === "saved" || value === "downloaded" ? value : "liked";

/** Title shown in the Profile collection: first non-empty line without markdown symbols. */
export const answerTitle = (content: string, fallback = "AI উত্তর") =>
  ((content.split("\n").find((line) => line.trim()) || fallback).replace(/[#*`>_~|]/g, "").trim() || fallback).slice(0, 120);

export async function answerContentKey(content: string): Promise<string> {
  const bytes = new TextEncoder().encode(content.trim());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("login_required");
  return id;
}

/** Adds an answer to the signed-in student's Profile collection; adding the same answer twice keeps one copy. */
export async function addToAnswerCollection(kind: AnswerCollectionKind, input: AnswerInput): Promise<void> {
  const content = input.content.trim();
  if (!content) throw new Error("empty_answer");
  const userId = await currentUserId();
  const { error } = await supabase.from("ai_answer_collection_items").upsert({
    user_id: userId,
    kind,
    title: answerTitle(input.title || content),
    content: content.slice(0, 100000),
    content_key: await answerContentKey(content),
    source: input.source?.slice(0, 200) ?? null,
    question: input.question?.trim().slice(0, 4000) || null,
    question_type: input.questionType?.trim().slice(0, 40) || null,
    subject: input.subject?.trim().slice(0, 120) || null,
  }, { onConflict: "user_id,kind,content_key", ignoreDuplicates: true });
  if (error) throw error;
}

export async function removeAnswerByContent(kind: AnswerCollectionKind, content: string): Promise<void> {
  const userId = await currentUserId();
  const { error } = await supabase.from("ai_answer_collection_items").delete()
    .eq("user_id", userId).eq("kind", kind).eq("content_key", await answerContentKey(content));
  if (error) throw error;
}

export async function removeAnswerCollectionItem(id: string): Promise<void> {
  const { error } = await supabase.from("ai_answer_collection_items").delete().eq("id", id);
  if (error) throw error;
}

export async function listAnswerCollection(kind: AnswerCollectionKind): Promise<AnswerCollectionItem[]> {
  const { data, error } = await supabase.from("ai_answer_collection_items")
    .select("id, kind, title, content, source, question, question_type, subject, created_at")
    .eq("kind", kind).order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as AnswerCollectionItem[];
}

export async function listAnswerCollectionEvents(): Promise<AnswerCollectionEvent[]> {
  const { data, error } = await supabase.from("ai_answer_collection_events")
    .select("id, actor_user_id, action, kind, title, subject, question_type, created_at")
    .order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return (data ?? []) as AnswerCollectionEvent[];
}
