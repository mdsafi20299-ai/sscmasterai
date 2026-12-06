import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { getVoicePersona } from "../_shared/voice-personas.ts";
import { VoiceRequestSchema, openAiVoice, geminiVoice } from "./voice-policy.ts";
import { GatewayError, generateSpeech } from "npm:@lovable.dev/ai-gateway";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { fetchOpenAIWithFallback, OPENAI_KEY_SLOTS } from "../_shared/openai-key-pool.ts";
const audioCorsHeaders = { ...corsHeaders, "Access-Control-Expose-Headers": "X-TTS-Provider" };

// ElevenLabs voices
const EL_FEMALE = "EXAVITQu4vr4xnSDxMaL"; // Sarah
const EL_MALE = "JBFqnCBsd6RMkjVDRZzb";   // George

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "method_not_allowed" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const authorization = req.headers.get("Authorization");
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!authorization?.startsWith("Bearer ") || !url || !anonKey) return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { data, error } = await createClient(url, anonKey).auth.getUser(authorization.slice(7).trim());
    if (error || !data.user) return new Response(JSON.stringify({ error: "login_required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const parsed = VoiceRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "invalid_voice_request", fields: parsed.error.flatten().fieldErrors }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { text, gender: requestedGender, lang, personaId } = parsed.data;
    const persona = getVoicePersona(personaId);
    const gender = persona?.gender ?? requestedGender;

    const elevenKey = Deno.env.get("ELEVENLABS_API_KEY");
    const hasOpenaiKey = OPENAI_KEY_SLOTS.some((name) => Boolean(Deno.env.get(name)));

    /* ---------- 1) ElevenLabs (preferred, most natural) ---------- */
    if (elevenKey && (!persona || !hasOpenaiKey)) {
      const voiceId = gender === "male" ? EL_MALE : EL_FEMALE;
      console.log("tts:elevenlabs", { lang, gender, chars: text.length });
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: { "xi-api-key": elevenKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            model_id: "eleven_v3",
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
              style: persona?.elevenLabsStyle ?? 0.4,
              use_speaker_boost: true,
            },
          }),
        },
      );
      if (res.ok) {
        return new Response(res.body, {
          headers: { ...audioCorsHeaders, "Content-Type": "audio/mpeg", "X-TTS-Provider": "elevenlabs" },
        });
      }
      console.error("elevenlabs error", res.status);
      // fall through to OpenAI
    }

    /* ---------- 2) OpenAI TTS fallback (server-side key only) ---------- */
    if (hasOpenaiKey) {
      console.log("tts:openai", { lang, gender, chars: text.length });
      const res = await fetchOpenAIWithFallback("/audio/speech", {
          model: "gpt-4o-mini-tts",
          voice: openAiVoice(gender, personaId),
          input: text,
          response_format: "mp3",
          instructions: `Speak naturally, clearly and warmly in the language of the text (locale: ${lang}). For Bengali use conversational Bangladeshi pronunciation. Use a ${gender} voice. You are ${persona?.name ?? "SSC Master AI"}, a friendly tutor. ${persona?.ttsStyle ?? "Use a warm, clear, natural delivery."}`,
        }, (name) => Deno.env.get(name), req.signal);
      if (res?.ok) {
        return new Response(res.body, {
          headers: { ...audioCorsHeaders, "Content-Type": "audio/mpeg", "X-TTS-Provider": "openai" },
        });
      }
      console.error("openai tts error", { status: res?.status });
      if (res && res.status !== 401 && res.status !== 429) return new Response(JSON.stringify({ error: "tts_failed" }), { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (res?.status === 429 && res.body) return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": res.headers.get("Retry-After") ?? "60" } });
      // fall through to Lovable AI speech
    }

    /* ---------- 3) Lovable AI speech (no external key; per-persona voice) ---------- */
    try {
      console.log("tts:lovable-ai", { lang, gender, chars: text.length });
      const speech = await generateSpeech({
        model: "google/gemini-3.1-flash-tts-preview",
        contents: [{
          role: "user",
          parts: [{ text: `${persona?.ttsStyle ?? "Use a warm, clear, natural delivery."} Read this aloud exactly, in natural ${lang.startsWith("bn") ? "Bangladeshi Bangla" : "English"}:\n${text}` }],
        }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoice(gender, personaId) } } },
        },
      });
      return new Response(speech.body, {
        headers: { ...audioCorsHeaders, "Content-Type": speech.contentType || "audio/wav", "X-TTS-Provider": "lovable-ai" },
      });
    } catch (error) {
      console.error("lovable-ai tts error", error instanceof GatewayError ? `${error.code} ${error.httpStatus}` : error instanceof Error ? error.name : "unknown");
    }

    /* ---------- 4) Nothing worked → client uses device voice ---------- */
    return new Response(JSON.stringify({ error: "tts_failed" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("tts error", e instanceof Error ? e.name : "unknown");
    return new Response(JSON.stringify({ error: "tts_failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
