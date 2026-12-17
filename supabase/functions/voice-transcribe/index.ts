import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { GatewayError, transcribeAudio } from "npm:@lovable.dev/ai-gateway";
import type {} from "./ai-gateway/models.d.ts";
import { geminiConfigured, transcribeWithGemini } from "../_shared/gemini-fallback.ts";
import { verifiedUserId } from "../_shared/verify-user.ts";

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const LanguageSchema = z.enum(["bn-BD", "en-US"]);

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "login_required" }, 401);
  if (!url || !anonKey) return json({ error: "server_configuration_error" }, 500);

  const authClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: authorization } },
  });
  const signedInUserId = await verifiedUserId(authClient, authorization);
  if (!signedInUserId) return json({ error: "login_required" }, 401);
  const authData = { user: { id: signedInUserId } };

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const language = LanguageSchema.safeParse(form?.get("language") ?? "bn-BD");
  if (!(audio instanceof File) || audio.size === 0) return json({ error: "invalid_request", fields: { audio: ["Audio file is required."] } }, 400);
  if (audio.size > MAX_AUDIO_BYTES) return json({ error: "audio_too_large" }, 413);
  if (!audio.type.startsWith("audio/") && !audio.type.startsWith("video/webm")) return json({ error: "invalid_request", fields: { audio: ["Unsupported audio type."] } }, 400);
  if (!language.success) return json({ error: "invalid_request", fields: { language: ["Use bn-BD or en-US."] } }, 400);

  try {
    const result = await transcribeAudio({
      model: "openai/gpt-transcribe",
      file: audio,
      language: language.data === "bn-BD" ? "bn" : "en",
      prompt: language.data === "bn-BD"
        ? "SSC student speaking Bangla, may mix English words."
        : "SSC student speaking English, may mix Bangla words.",
    });
    const text = (typeof result === "string" ? result : result.text ?? "").trim();
    return json({ text });
  } catch (error) {
    if (error instanceof GatewayError && error.httpStatus !== 403 && geminiConfigured()) {
      // Lovable AI refused: transcribe with the owner's Gemini key instead.
      try {
        const text = await transcribeWithGemini(audio, language.data === "bn-BD" ? "bn" : "en", req.signal);
        return json({ text });
      } catch {
        console.error("voice-transcribe Gemini fallback failed");
      }
    }
    if (error instanceof GatewayError) {
      console.error("voice-transcribe gateway error", error.code, error.httpStatus);
      const status = error.httpStatus && error.httpStatus >= 400 ? error.httpStatus : 502;
      if (error.name === "PaymentRequiredError") return json({ error: "workspace_credits_exhausted" }, 402);
      return json({ error: "transcription_failed", code: error.code }, status);
    }
    console.error("voice-transcribe error", error instanceof Error ? error.name : "unknown");
    return json({ error: "transcription_failed" }, 500);
  }
});
