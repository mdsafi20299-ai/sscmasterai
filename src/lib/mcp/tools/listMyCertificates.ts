import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_certificates",
  title: "List my certificates",
  description: "List the signed-in student's server-issued certificates, including current valid or revoked status.",
  inputSchema: { limit: z.number().int().min(1).max(50).default(10).describe("How many certificates to return (1–50).") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    const { data, error } = await supabaseForUser(ctx).from("student_certificates")
      .select("certificate_code,certificate_type,subject,marks,total_marks,grade,exam_date,status,issued_at")
      .order("issued_at", { ascending: false }).limit(limit);
    if (error) throw new ToolError("Could not load your certificates.");
    const certificates = (data ?? []).map((row) => ({
      certificateCode: row.certificate_code,
      certificateType: row.certificate_type,
      subject: row.subject,
      marks: row.marks,
      totalMarks: row.total_marks,
      grade: row.grade,
      examDate: row.exam_date,
      status: row.status,
      issuedAt: row.issued_at,
    }));
    return {
      content: [{ type: "text", text: certificates.length ? certificates.map((row) => `${row.certificateCode} · ${row.subject} · ${row.grade} · ${row.status}`).join("\n") : "No certificates issued yet." }],
      structuredContent: { certificates },
    };
  },
});
