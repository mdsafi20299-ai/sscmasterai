import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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
- কথ্য, স্বাভাবিক ও পরিষ্কারভাবে বলো; সহজ প্রশ্নে সংক্ষেপে এবং জটিল প্রশ্নে প্রয়োজনমতো বিস্তারিত উত্তর দাও।
- markdown, bullet, তারকা চিহ্ন বা কোড ব্লক ব্যবহার করবে না।
- বাক্যের নির্দিষ্ট সীমা নেই; শোনার সুবিধায় যথাযথ বিরতি ও স্বাভাবিক বাক্য ব্যবহার করো।
- উত্তর দেবে এই ভাষায়: ${lang}।
${screen ? `- ব্যবহারকারী এখন "${screen}" স্ক্রিনে আছে; পরামর্শ সেই অনুযায়ী দাও।` : ""}`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const lang = typeof body?.lang === "string" ? body.lang : "বাংলা";
    const screen = typeof body?.screen === "string" ? body.screen : undefined;

    if (!messages.length) {
      return new Response(JSON.stringify({ error: "messages_required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");

    const payload = {
      messages: [{ role: "system", content: persona(lang, screen) }, ...messages.slice(-20)],
      stream: true,
    };

    if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, model: "gpt-4o-mini" }),
      });
      if (res.ok) {
        return new Response(res.body, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      }
      console.error("openai chat error", res.status, await res.text());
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
      const details = await res.text();
      console.error("gateway error", res.status, details);
      return new Response(JSON.stringify({ error: "ai_failed", status: res.status, details }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(res.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("voice-assistant error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
