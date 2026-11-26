import { supabase } from "@/integrations/supabase/client";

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
  const { data: userRes } = await supabase.auth.getUser();
  const { error } = await supabase.from("app_content").insert({
    kind: draft.kind,
    title: draft.title,
    subject: draft.subject ?? null,
    description: draft.description ?? null,
    payload: draft as never,
    published: true,
    created_by: userRes.user?.id ?? null,
  });
  if (error) throw error;
};

export const fetchContent = async (kind?: string): Promise<AppContentRow[]> => {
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
