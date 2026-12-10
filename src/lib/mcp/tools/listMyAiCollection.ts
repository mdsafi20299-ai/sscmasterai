import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_ai_collection",
  title: "List my saved AI answers",
  description: "List AI answers the signed-in student liked, saved or downloaded in the app.",
  inputSchema: {
    kind: z.enum(["liked", "saved", "downloaded"]).optional().describe("Only this kind of saved answer."),
    limit: z.number().int().min(1).max(50).default(10).describe("How many answers to return (1–50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ kind, limit }, ctx) => {
    let query = supabaseForUser(ctx).from("ai_answer_collection_items")
      .select("kind,title,question,subject,content,created_at").order("created_at", { ascending: false }).limit(limit);
    if (kind) query = query.eq("kind", kind);
    const { data, error } = await query;
    if (error) throw new ToolError("Could not load your AI collection.");
    const answers = (data ?? []).map((a) => ({ kind: a.kind, title: a.title, question: a.question, subject: a.subject, answer: a.content.slice(0, 4000), savedAt: a.created_at }));
    return {
      content: [{ type: "text", text: answers.length ? answers.map((a) => `[${a.kind}] ${a.question ?? a.title}`).join("\n") : "Your AI collection is empty." }],
      structuredContent: { answers },
    };
  },
});
