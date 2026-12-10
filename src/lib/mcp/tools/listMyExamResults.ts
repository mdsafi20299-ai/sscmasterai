import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_exam_results",
  title: "List my exam results",
  description: "List the signed-in student's saved practice exam results, newest first.",
  inputSchema: { limit: z.number().int().min(1).max(50).default(10).describe("How many results to return (1–50).") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    const { data, error } = await supabaseForUser(ctx).from("exam_attempts")
      .select("subject,chapter,total,correct,wrong,skipped,percent,duration_sec,taken_at")
      .order("taken_at", { ascending: false }).limit(limit);
    if (error) throw new ToolError("Could not load exam results.");
    const results = (data ?? []).map((r) => ({ subject: r.subject, chapter: r.chapter, total: r.total, correct: r.correct, wrong: r.wrong, skipped: r.skipped, percent: r.percent, durationSec: r.duration_sec, takenAt: r.taken_at }));
    return {
      content: [{ type: "text", text: results.length ? results.map((r) => `${r.takenAt.slice(0, 10)} · ${r.subject}: ${r.correct}/${r.total} (${r.percent}%)`).join("\n") : "No saved exams yet." }],
      structuredContent: { results },
    };
  },
});
