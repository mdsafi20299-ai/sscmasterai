import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type ChapterNoteState = { status: "loading" | "ready" | "failed"; note?: string };

/**
 * Loads the AI-written note of each chapter, two at a time so a long book does not flood the AI service.
 * Notes are written once on the server and shared, so most opens only read saved notes.
 */
export function useChapterNotes(chapterIds: string[]) {
  const key = chapterIds.join(",");
  const [notes, setNotes] = useState<Record<string, ChapterNoteState>>({});
  const [attempt, setAttempt] = useState(0);
  const settled = useRef<Record<string, ChapterNoteState>>({});
  useEffect(() => {
    let active = true;
    const ids = key ? key.split(",") : [];
    const queue = ids.filter((id) => settled.current[id]?.status !== "ready");
    setNotes(Object.fromEntries(ids.map((id) => [id, settled.current[id]?.status === "ready" ? settled.current[id] : { status: "loading" as const }])));
    const worker = async () => {
      for (let id = queue.shift(); id && active; id = queue.shift()) {
        const chapterId = id;
        const { data, error } = await supabase.functions.invoke("chapter-note", { body: { sectionId: chapterId } });
        const note = !error && typeof data?.note === "string" ? data.note : "";
        const state: ChapterNoteState = note ? { status: "ready", note } : { status: "failed" };
        settled.current[chapterId] = state;
        if (active) setNotes((previous) => ({ ...previous, [chapterId]: state }));
      }
    };
    void Promise.all([worker(), worker()]);
    return () => { active = false; };
  }, [key, attempt]);
  const states = Object.values(notes);
  return {
    notes,
    ready: states.filter((state) => state.status === "ready").length,
    failed: states.filter((state) => state.status === "failed").length,
    loading: states.some((state) => state.status === "loading"),
    retry: () => setAttempt((value) => value + 1),
  };
}
