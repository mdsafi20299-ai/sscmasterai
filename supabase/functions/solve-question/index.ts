import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  generateResponse,
  type ResponsesRequest,
} from "@lovable.dev/ai-gateway";
import { createClient } from "@supabase/supabase-js";
import type {} from "../../../src/generated/ai-gateway/models.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const IMAGE_DATA_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_IMAGE_DATA_LENGTH = 4_200_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: "login_required" }, 401);
  }

  try {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

    const contentLength = Number(req.headers.get("content-length") || "0");
    if (Number.isFinite(contentLength) && contentLength > 4_800_000) {
      return jsonResponse({ error: "image_too_large" }, 413);
    }

    const body: unknown = await req.json();
    if (!isRecord(body)) return jsonResponse({ error: "invalid_request" }, 400);

    const question = typeof body.question === "string" ? body.question.trim() : "";
    const imageData = typeof body.imageData === "string" ? body.imageData : "";
    if (!question && !imageData) return jsonResponse({ error: "question_required" }, 400);
    if (question.length > 8_000) return jsonResponse({ error: "question_too_long" }, 400);
    if (body.imageData !== undefined && body.imageData !== null && typeof body.imageData !== "string") {
      return jsonResponse({ error: "invalid_image" }, 400);
    }
    if (imageData && (imageData.length > MAX_IMAGE_DATA_LENGTH || !IMAGE_DATA_PATTERN.test(imageData))) {
      return jsonResponse({ error: "invalid_or_large_image" }, 413);
    }

    const content: Array<
      | { type: "input_text"; text: string }
      | { type: "input_image"; image_url: string; detail: "auto" }
    > = [{
      type: "input_text",
      text: question || "ছবিতে থাকা SSC প্রশ্নটি পড়ে বাংলায় ধাপে ধাপে সমাধান করো।",
    }];
    if (imageData) content.push({ type: "input_image", image_url: imageData, detail: "auto" });

    const request = {
      model: "openai/gpt-6-astra",
      instructions: [
        "তুমি SSC Master AI, বাংলাদেশের SSC শিক্ষার্থীদের শিক্ষক।",
        "প্রশ্নের উত্তর বাংলায় ধাপে ধাপে দাও। প্রথমে কী জানতে চাওয়া হয়েছে বলো, তারপর দরকারি ধারণা বা সূত্র, সমাধানের ধাপ, এবং শেষে স্পষ্ট উত্তর দাও।",
        "গণিত সাধারণ লেখা ও প্রচলিত চিহ্নে বোঝাও; LaTeX ব্যবহার কোরো না।",
        "ছবি অস্পষ্ট হলে অনুমান না করে কোন অংশটি পরিষ্কার নয় তা জানাও।",
        "শিক্ষামূলক ব্যাখ্যা দাও; গোপন chain-of-thought নয়, শিক্ষার্থীর বোঝার উপযোগী সংক্ষিপ্ত ধাপ দাও।",
      ].join("\n"),
      input: [{ role: "user", content }],
    } satisfies ResponsesRequest;

    const result = await generateResponse(request);
    const answer = result.output.flatMap((item) =>
      item.type === "message"
        ? item.content.flatMap((part) => part.type === "output_text" ? [part.text] : [])
        : []
    ).join("\n").trim();

    if (!answer) return jsonResponse({ error: "empty_answer" }, 502);
    return jsonResponse({ answer, incomplete: result.status === "incomplete" });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("Question solver Gateway failure", {
        code: error.code,
        httpStatus: error.httpStatus,
        outcome: error.outcome,
        recovery: error.recovery,
        ids: error.ids,
      });
      if (error instanceof PaymentRequiredError) return jsonResponse({ error: "credits_required" }, 402);
      if (error instanceof RateLimitError) return jsonResponse({ error: "rate_limited" }, 429);
      return jsonResponse({ error: "ai_unavailable" }, 502);
    }
    console.error("Question solver request failed");
    return jsonResponse({ error: "ai_unavailable" }, 500);
  }
});