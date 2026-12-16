import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";
import { schoolBookScope } from "@/lib/schoolAccess";

export default defineTool({
  name: "list_my_books",
  title: "List my class books",
  description: "List the published 2026 NCTB books for the signed-in student's saved class and School/Madrasa choice.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const db = supabaseForUser(ctx);
    const { data: profile, error: profileError } = await db.from("profiles").select("student_class,education_type").eq("user_id", ctx.getUserId()).maybeSingle();
    if (profileError) throw new ToolError("Could not read your profile.");
    const scope = schoolBookScope(profile);
    if (!scope) throw new ToolError("Choose a valid Class and School/Madrasa system in the app before opening books.");
    const { studentClass, educationType } = scope;
    const { data, error } = await db.from("school_books").select("id,title,medium,edition,read_url,source_url")
      .eq("published", true).eq("edition", scope.edition).eq("medium", scope.medium).eq("education_type", educationType)
      .contains("classes", [studentClass]).order("sort_order").limit(60);
    if (error) throw new ToolError("Could not load books.");
    const books = (data ?? []).map((b) => ({ id: b.id, title: b.title, medium: b.medium, edition: b.edition, readUrl: b.read_url, sourceUrl: b.source_url }));
    return {
      content: [{ type: "text", text: books.length ? books.map((b) => `• ${b.title} (${b.edition})`).join("\n") : "No published books for your class yet." }],
      structuredContent: { studentClass, educationType, books },
    };
  },
});
