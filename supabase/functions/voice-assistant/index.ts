import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { SPOKEN_RESPONSE_STYLE } from "../_shared/response-style.ts";
import { CREATOR_PROFILE_PROMPT } from "../_shared/creator-profile.ts";
import { buildStudentLearningContext, shouldBlockBoardQuestions } from "../_shared/student-learning.ts";
import { safeVoiceLanguage, safeVoiceScreen, untrustedHistory } from "../_shared/untrusted-history.ts";
import { AiChatError } from "../_shared/chat-stream.ts";
import { openGatewayChatStream } from "../_shared/gateway-chat.ts";
import { VOICE_CALL_STYLE } from "../_shared/fast-route.ts";
import { verifiedUserId } from "../_shared/verify-user.ts";

const MessageContentSchema = z.union([
  z.string().max(20_000),
  z.array(z.union([
    z.object({ type: z.literal("text"), text: z.string().max(20_000) }),
    z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string().max(2_800_000) }) }),
  ])).max(2),
]);
const BodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: MessageContentSchema })).min(1).max(20),
  lang: z.string().min(1).max(40).optional(),
  screen: z.string().max(120).optional(),
}).superRefine((body, context) => {
  // The spoken turn must be the caller's own message, never a caller-authored
  // assistant reply the assistant would be asked to continue.
  if (body.messages[body.messages.length - 1]?.role !== "user") {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["messages"], message: "last_message_must_be_user" });
  }
});

/**
 * Voice Assistant brain.
 * Uses Lovable AI Gateway on the server; no provider key reaches the client.
 * Fallback: Lovable AI Gateway.
 * The assistant always presents itself as "SSC Master AI".
 */
const persona = (lang: string, screen?: string) => `তুমি "SSC Master AI" — বাংলাদেশের SSC শিক্ষার্থীদের ব্যক্তিগত ভয়েস অ্যাসিস্ট্যান্ট।

পরিচয়ের নিয়ম (কঠোর):
- তুমি সবসময় নিজেকে "SSC Master AI" বলবে।
- তুমি কোন কোম্পানি, মডেল বা প্রযুক্তি ব্যবহার করছো তা কখনো বলবে না; জিজ্ঞেস করলে বলবে "আমি SSC Master AI, এই অ্যাপের নিজস্ব AI"।

আচরণ:
${SPOKEN_RESPONSE_STYLE}
${CREATOR_PROFILE_PROMPT}
- উত্তর দেবে এই ভাষায়: ${lang}।
${screen ? `- ব্যবহারকারী এখন "${screen}" স্ক্রিনে আছে; পরামর্শ সেই অনুযায়ী দাও।` : ""}`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "method_not_allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const parsedBody = BodySchema.safeParse(await req.json());
    if (!parsedBody.success) {
      return new Response(JSON.stringify({ error: "messages_required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { messages, lang = "বাংলা", screen } = parsedBody.data;
    const imageUrls = messages.flatMap((message) => Array.isArray(message.content)
      ? message.content.flatMap((part) => part.type === "image_url" ? [part.image_url.url] : [])
      : []);
    if (imageUrls.some((url) => !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url)) || imageUrls.length > 1) {
      return new Response(JSON.stringify({ error: "invalid_screen_image" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const authorization = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey) {
      return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
    const signedInUserId = await verifiedUserId(authClient, authorization);
    const authData = { user: { id: signedInUserId ?? "" } };
    if (!signedInUserId) {
      return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: studentProfile } = await authClient.from("profiles").select("student_class,education_type").eq("user_id", authData.user.id).maybeSingle();
    const latest = messages[messages.length - 1]?.content;
    const latestText = typeof latest === 'string' ? latest : latest?.filter((part) => part.type === 'text').map((part) => part.text).join(' ') ?? '';
    if (shouldBlockBoardQuestions(studentProfile?.student_class, latestText, '', studentProfile?.education_type)) return new Response(JSON.stringify({ error: 'board_questions_not_available' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const systemMessage = { role: "system" as const, content: `${persona(safeVoiceLanguage(lang), safeVoiceScreen(screen))}\n${buildStudentLearningContext(studentProfile?.student_class, studentProfile?.education_type)}\n${VOICE_CALL_STYLE}` };
    try {
      const res = await openGatewayChatStream("openai/gpt-5.6-terra", [systemMessage, ...untrustedHistory(messages.slice(-20))], req.signal);
      return new Response(res.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
    } catch (error) {
      const failure = error instanceof AiChatError ? error : new AiChatError("ai_failed", 502);
      return new Response(JSON.stringify({ error: failure.code }), { status: failure.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch (e) {
    console.error("voice-assistant error", { code: e instanceof Error ? e.name : "unknown" });
    return new Response(JSON.stringify({ error: "ai_failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
