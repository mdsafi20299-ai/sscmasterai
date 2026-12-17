import { supabase } from "@/integrations/supabase/client";
import { pickedModelField } from "@/data/aiModels";

export type PracticeAiResult = {
  score: number | null;
  feedback: string;
  strengths: string[];
  improvements: string[];
  nextTask: string;
};

const readText = (value: unknown) => typeof value === "string" ? value : "";

export const parsePracticeAiResult = (content: string): PracticeAiResult => {
  const fallback: PracticeAiResult = { score: null, feedback: content, strengths: [], improvements: [], nextTask: "" };
  try {
    const first = content.indexOf("{");
    const last = content.lastIndexOf("}");
    if (first < 0 || last <= first) return fallback;
    const value: unknown = JSON.parse(content.slice(first, last + 1));
    if (typeof value !== "object" || value === null || Array.isArray(value)) return fallback;
    const record = value as Record<string, unknown>;
    const rawScore = record.score;
    const score = typeof rawScore === "number" && Number.isFinite(rawScore) ? Math.min(100, Math.max(0, Math.round(rawScore))) : null;
    return {
      score,
      feedback: readText(record.feedback) || content,
      strengths: Array.isArray(record.strengths) ? record.strengths.filter((item): item is string => typeof item === "string").slice(0, 5) : [],
      improvements: Array.isArray(record.improvements) ? record.improvements.filter((item): item is string => typeof item === "string").slice(0, 5) : [],
      nextTask: readText(record.next_task),
    };
  } catch {
    return fallback;
  }
};

export const requestSkillPracticeAi = async (mode: "skill-practice-generate" | "skill-practice", prompt: string) => {
  const { data, error } = await supabase.functions.invoke("chat", {
    body: {
      mode,
      ...pickedModelField(),
      requestId: crypto.randomUUID(),
      message: prompt,
      messages: [{ role: "user", content: prompt }],
      jsonResponse: true,
    },
  });
  if (error) throw error;
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
    throw new Error(data.error);
  }
  if (!data || typeof data !== "object" || !("content" in data) || typeof data.content !== "string") {
    throw new Error("practice_ai_response_unavailable");
  }
  return data.content;
};