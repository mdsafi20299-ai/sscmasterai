import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { DEFAULT_SINGLE_MODEL_POLICY } from "../_shared/ai-model-policy.ts";
import { buildChapterNotePrompt, cleanChapterNote } from "../_shared/chapter-note.ts";
import { chatDelta, chatEvents } from "../_shared/chat-stream.ts";
import { openGatewayChatStream } from "../_shared/gateway-chat.ts";
import { verifiedUserId } from "../_shared/verify-user.ts";

const BodySchema = z.object({ sectionId: z.string().uuid() });
const NOTE_VERSION = `${DEFAULT_SINGLE_MODEL_POLICY.id}:chapter-summary-v2`;
const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "login_required" }, 401);
  if (!url || !anonKey || !serviceKey) return json({ error: "server_configuration_error" }, 500);
  const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }, global: { headers: { Authorization: authorization } } });
  const userId = await verifiedUserId(authClient, authorization);
  if (!userId) return json({ error: "login_required" }, 401);

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request", fields: parsed.error.flatten().fieldErrors }, 400);
  const { sectionId } = parsed.data;

  // Read as the student: row-level rules only return verified, published chapters of their own class and system.
  const { data: chapter } = await authClient.from("school_book_sections")
    .select("id,book_id,title,section_type,lesson_text").eq("id", sectionId).eq("verified", true).eq("published", true).maybeSingle();
  if (!chapter || chapter.section_type !== "chapter") return json({ error: "chapter_not_available" }, 404);

  const serviceClient = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: cached } = await serviceClient.from("book_chapter_notes").select("note,model").eq("section_id", sectionId).maybeSingle();
  if (cached?.note && cached.model === NOTE_VERSION) return json({ note: cached.note, cached: true });

  const [{ data: book }, { data: topics }, { data: profile }] = await Promise.all([
    authClient.from("school_books").select("title").eq("id", chapter.book_id).maybeSingle(),
    authClient.from("school_book_sections").select("title,lesson_text").eq("parent_id", sectionId).eq("verified", true).eq("published", true).order("sort_order").limit(12),
    authClient.from("profiles").select("student_class,education_type").eq("user_id", userId).maybeSingle(),
  ]);
  if (!book) return json({ error: "chapter_not_available" }, 404);

  const prompt = buildChapterNotePrompt({
    bookTitle: book.title, chapterTitle: chapter.title, topics: (topics ?? []).map((topic) => topic.title),
    sourceMaterial: [chapter.lesson_text ?? "", ...(topics ?? []).map((topic) => topic.lesson_text ?? "")].filter(Boolean).join("\\n"),
    studentClass: typeof profile?.student_class === "number" ? profile.student_class : null,
    educationType: typeof profile?.education_type === "string" ? profile.education_type : null,
  });
  let note: string | null = null;
  try {
    const response = await openGatewayChatStream(DEFAULT_SINGLE_MODEL_POLICY.engineId, [
      { role: "system", content: prompt.system },
      { role: "user", content: prompt.user },
    ], req.signal);
    let output = "";
    for await (const event of chatEvents(response)) output += chatDelta(event);
    note = cleanChapterNote(output);
  } catch {
    console.error("Chapter note generation failed");
    return json({ error: "note_unavailable" }, 502);
  }
  if (!note) return json({ error: "note_unavailable" }, 502);

  // Two students may ask at once: the first saved note wins and both get that same note.
  await serviceClient.from("book_chapter_notes").upsert({ section_id: sectionId, note, model: NOTE_VERSION }, { onConflict: "section_id" });
  const { data: saved } = await serviceClient.from("book_chapter_notes").select("note").eq("section_id", sectionId).maybeSingle();
  return json({ note: saved?.note ?? note, cached: false });
});
