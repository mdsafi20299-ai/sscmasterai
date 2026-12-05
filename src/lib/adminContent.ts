import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type ContentQuestion = {
  q: string;
  options?: string[];
  answer?: string;
  explanation?: string;
};

export type AdminContentDraft = {
  kind: string;
  title: string;
  subject?: string;
  description?: string;
  questions?: ContentQuestion[];
  [k: string]: unknown;
};

export type AppContentRow = {
  id: string;
  kind: string;
  title: string;
  subject: string | null;
  description: string | null;
  payload: AdminContentDraft;
  created_at: string;
};

const KINDS = ["model_test", "quiz", "note", "announcement", "question_bank", "lesson"];

/** Extract the first JSON block from an AI answer that looks like publishable content. */
export const extractDraft = (text: string): AdminContentDraft | null => {
  const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  for (const b of blocks) {
    try {
      const parsed = JSON.parse(b.trim());
      if (parsed && typeof parsed === "object" && typeof parsed.title === "string" && KINDS.includes(parsed.kind)) {
        return parsed as AdminContentDraft;
      }
    } catch {
      /* not json */
    }
  }
  return null;
};

export const publishContent = async (draft: AdminContentDraft) => {
  const serializedDraft = JSON.stringify(draft);
  if (!serializedDraft) throw new Error("Content draft could not be serialized.");
  const payload = JSON.parse(serializedDraft) as Json;
  const { data: contentId, error } = await supabase.rpc("admin_publish_content", {
    _kind: draft.kind,
    _title: draft.title,
    _subject: draft.subject ?? null,
    _description: draft.description ?? null,
    _payload: payload,
  });
  if (error) throw error;
  if (!contentId) throw new Error("Published content ID was not returned.");
  const { data: published, error: verifyError } = await supabase.from("app_content")
    .select("id,published")
    .eq("id", contentId)
    .maybeSingle();
  if (verifyError || !published || published.published !== true) {
    throw new Error("Published content could not be verified.");
  }
  return contentId;
};

export const fetchContent = async (kind?: string): Promise<AppContentRow[]> => {
  if (kind && ["model_test", "quiz", "lesson", "question_bank"].includes(kind)) {
    const { data, error } = await supabase.rpc("get_my_school_content", { _kind: kind });
    if (error) throw error;
    return (data ?? []) as unknown as AppContentRow[];
  }
  let query = supabase
    .from("app_content")
    .select("id, kind, title, subject, description, payload, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (kind) query = query.eq("kind", kind);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as AppContentRow[];
};
