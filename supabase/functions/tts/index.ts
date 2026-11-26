import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ElevenLabs voices
const EL_FEMALE = "EXAVITQu4vr4xnSDxMaL"; // Sarah
const EL_MALE = "JBFqnCBsd6RMkjVDRZzb";   // George

// OpenAI voices (used when ElevenLabs is not configured)
const OA_FEMALE = "shimmer";
const OA_MALE = "onyx";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { text, gender, lang, voiceId: customVoice } = await req.json();
    if (!text || typeof text !== "string" || text.length > 4500) {
      return new Response(JSON.stringify({ error: "invalid_text" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const elevenKey = Deno.env.get("ELEVENLABS_API_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");

    /* ---------- 1) ElevenLabs (preferred, most natural) ---------- */
    if (elevenKey) {
      const voiceId = typeof customVoice === "string" && customVoice
        ? customVoice
        : gender === "male" ? EL_MALE : EL_FEMALE;
      console.log("tts:elevenlabs", { lang, gender, chars: text.length });
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: { "xi-api-key": elevenKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            model_id: "eleven_multilingual_v2",
            voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.4, use_speaker_boost: true },
          }),
        },
      );
      if (res.ok) {
        return new Response(res.body, {
          headers: { ...corsHeaders, "Content-Type": "audio/mpeg", "X-TTS-Provider": "elevenlabs" },
        });
      }
      const details = await res.text();
      console.error("elevenlabs error", res.status, details);
      // fall through to OpenAI
    }

    /* ---------- 2) OpenAI TTS fallback (server-side key only) ---------- */
    if (openaiKey) {
      console.log("tts:openai", { lang, gender, chars: text.length });
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-4o-mini-tts",
          voice: gender === "male" ? OA_MALE : OA_FEMALE,
          input: text,
          response_format: "mp3",
          instructions: `Speak naturally and warmly in the language of the text (locale: ${lang || "bn-BD"}). You are SSC Master AI, a friendly tutor.`,
        }),
      });
      if (res.ok) {
        return new Response(res.body, {
          headers: { ...corsHeaders, "Content-Type": "audio/mpeg", "X-TTS-Provider": "openai" },
        });
      }
      const details = await res.text();
      console.error("openai tts error", res.status, details);
      return new Response(JSON.stringify({ error: "tts_failed", status: res.status, details }), {
        status: res.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    /* ---------- 3) Nothing configured → client uses device voice ---------- */
    return new Response(JSON.stringify({ error: "tts_not_configured" }), {
      status: 501,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("tts error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
