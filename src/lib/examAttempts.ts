import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { ExamRecord } from "@/lib/examHistory";

export type ExamAttemptQuestion = ExamRecord["questions"][number];
export type ExamAttempt = Omit<ExamRecord, "questions"> & { questions: ExamAttemptQuestion[] };

const isQuestion = (value: unknown): value is ExamAttemptQuestion => {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.question === "string" && Array.isArray(row.options) && row.options.every((o) => typeof o === "string")
    && typeof row.correctIndex === "number" && typeof row.userIndex === "number";
};

export const parseAttemptQuestions = (value: Json | null): ExamAttemptQuestion[] =>
  Array.isArray(value) ? value.filter(isQuestion).map((q) => ({ ...q, explanation: typeof q.explanation === "string" ? q.explanation : "" })) : [];

/** Saves a finished exam to the signed-in student's account (idempotent per attempt id). */
export async function saveExamAttempt(record: ExamRecord) {
  const { error } = await supabase.from("exam_attempts").upsert({
    client_attempt_id: record.id,
    subject: record.subject,
    chapter: record.chapter ?? null,
    total: record.total,
    correct: record.correct,
    wrong: record.wrong,
    skipped: record.skipped,
    percent: record.percent,
    duration_sec: record.durationSec,
    questions: record.questions as unknown as Json,
    taken_at: new Date(record.takenAt).toISOString(),
  }, { onConflict: "user_id,client_attempt_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function listExamAttempts(limit = 100): Promise<ExamAttempt[]> {
  const { data, error } = await supabase.from("exam_attempts")
    .select("client_attempt_id,subject,chapter,total,correct,wrong,skipped,percent,duration_sec,questions,taken_at")
    .order("taken_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.client_attempt_id,
    subject: row.subject,
    chapter: row.chapter ?? undefined,
    total: row.total,
    correct: row.correct,
    wrong: row.wrong,
    skipped: row.skipped,
    percent: row.percent,
    durationSec: row.duration_sec,
    takenAt: new Date(row.taken_at).getTime(),
    questions: parseAttemptQuestions(row.questions),
  }));
}

/** Oldest attempt gets serial 1, so numbers never change when new exams are added. */
export const withSerials = <T extends { takenAt: number }>(attempts: T[]) => {
  const ordered = [...attempts].sort((a, b) => b.takenAt - a.takenAt);
  return ordered.map((attempt, index) => ({ ...attempt, serial: ordered.length - index }));
};

/**
 * Builds a re-practice set from saved attempts: questions answered wrong or
 * skipped come first, each question appears once (latest attempt wins).
 */
export function buildRepracticeSet(attempts: ExamAttempt[], limit = 25, subject?: string) {
  const seen = new Map<string, ExamAttemptQuestion & { missed: boolean; takenAt: number }>();
  for (const attempt of [...attempts].sort((a, b) => b.takenAt - a.takenAt)) {
    if (subject && attempt.subject !== subject) continue;
    for (const q of attempt.questions) {
      const key = q.question.replace(/\s+/g, " ").trim().toLowerCase();
      if (!key || seen.has(key) || q.correctIndex < 0 || q.correctIndex >= q.options.length) continue;
      seen.set(key, { ...q, missed: q.userIndex !== q.correctIndex, takenAt: attempt.takenAt });
    }
  }
  const all = [...seen.values()];
  const ordered = [...all.filter((q) => q.missed), ...all.filter((q) => !q.missed)];
  return ordered.slice(0, Math.max(0, limit)).map(({ question, options, correctIndex, explanation }) => ({ question, options, correctIndex, explanation }));
}
