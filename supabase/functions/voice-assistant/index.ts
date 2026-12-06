import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { SPOKEN_RESPONSE_STYLE } from "../_shared/response-style.ts";
import { CREATOR_PROFILE_PROMPT } from "../_shared/creator-profile.ts";
import { buildStudentLearningContext, shouldBlockBoardQuestions } from "../_shared/student-learning.ts";
import { safeVoiceLanguage, safeVoiceScreen, untrustedHistory } from "../_shared/untrusted-history.ts";
import { fetchOpenAIWithFallback } from "../_shared/openai-key-pool.ts";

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
 * Primary: OpenAI (server-side OPENAI_API_KEY, never exposed to the client).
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
    const accessToken = authorization.slice("Bearer ".length).trim();
    const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: studentProfile } = await authClient.from("profiles").select("student_class").eq("user_id", authData.user.id).maybeSingle();
    const latest = messages[messages.length - 1]?.content;
    const latestText = typeof latest === 'string' ? latest : latest?.filter((part) => part.type === 'text').map((part) => part.text).join(' ') ?? '';
    if (shouldBlockBoardQuestions(studentProfile?.student_class, latestText)) return new Response(JSON.stringify({ error: 'board_questions_not_available' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");

    const payload = {
      messages: [{ role: "system", content: `${persona(safeVoiceLanguage(lang), safeVoiceScreen(screen))}\n${buildStudentLearningContext(studentProfile?.student_class)}` }, ...untrustedHistory(messages.slice(-20))],
      stream: true,
    };

    const openaiResponse = await fetchOpenAIWithFallback("/chat/completions", { ...payload, model: "gpt-4o-mini" }, (name) => Deno.env.get(name), req.signal);
    if (openaiResponse) {
      const res = openaiResponse;
      if (res.ok) {
        return new Response(res.body, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      }
      console.error("openai chat error", { status: res.status });
      if (res.status !== 401 && res.status !== 429) return new Response(JSON.stringify({ error: "ai_failed", status: res.status }), { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (res.status === 429 && res.body) return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": res.headers.get("Retry-After") ?? "60" } });
    }

    if (!lovableKey) {
      return new Response(JSON.stringify({ error: "no_ai_configured" }), {
        status: 501, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, model: "openai/gpt-5.6-sol", reasoning_effort: "none" }),
    });
    if (!res.ok) {
      console.error("gateway error", { status: res.status });
      return new Response(JSON.stringify({ error: "ai_failed", status: res.status }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(res.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("voice-assistant error", { code: e instanceof Error ? e.name : "unknown" });
    return new Response(JSON.stringify({ error: "ai_failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
