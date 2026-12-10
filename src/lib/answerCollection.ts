import { supabase } from "@/integrations/supabase/client";

export type AnswerCollectionKind = "liked" | "saved" | "downloaded";
export const ANSWER_COLLECTION_KINDS: AnswerCollectionKind[] = ["liked", "saved", "downloaded"];

export type AnswerCollectionItem = {
  id: string;
  kind: AnswerCollectionKind;
  title: string;
  content: string;
  source: string | null;
  created_at: string;
};

export type AnswerInput = { title: string; content: string; source?: string };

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
    .select("id, kind, title, content, source, created_at")
    .eq("kind", kind).order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as AnswerCollectionItem[];
}
