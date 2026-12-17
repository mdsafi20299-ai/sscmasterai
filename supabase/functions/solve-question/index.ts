import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  generateResponse,
  type ResponsesRequest,
} from "@lovable.dev/ai-gateway";
import { createClient } from "@supabase/supabase-js";
import type {} from "../../../src/generated/ai-gateway/models.d.ts";
import { geminiConfigured, generateGeminiText } from "../_shared/gemini-fallback.ts";
import { getModelPolicy } from "../_shared/ai-model-policy.ts";
import { gatewayOnCooldown, noteGatewayOutOfCredits } from "../_shared/fast-route.ts";
import { AiChatError } from "../_shared/chat-stream.ts";
import { validateSolverPayload } from "../_shared/question-solver-validation.ts";
import { READABLE_MARKDOWN_STYLE } from "../_shared/response-style.ts";
import { buildStudentLearningContext, shouldBlockBoardQuestions } from "../_shared/student-learning.ts";
import { verifiedUserId } from "../_shared/verify-user.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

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
    const signedInUserId = await verifiedUserId(authClient, authorization);
    if (!signedInUserId) return jsonResponse({ error: "login_required" }, 401);
    const authData = { user: { id: signedInUserId } };
    const { data: studentProfile } = await authClient.from("profiles").select("student_class,education_type").eq("user_id", authData.user.id).maybeSingle();

    const contentLength = Number(req.headers.get("content-length") || "0");
    if (Number.isFinite(contentLength) && contentLength > 12_600_000) {
      return jsonResponse({ error: "image_too_large" }, 413);
    }

    const body: unknown = await req.json();
    const validation = validateSolverPayload(body);
    if (!validation.valid) return jsonResponse({ error: validation.error }, validation.status);
    const { question, images } = validation.payload;
    const pickedId = typeof body === "object" && body !== null ? (body as { aiModel?: unknown }).aiModel : undefined;
    const pickedEngine = typeof pickedId === "string" && pickedId.length <= 100 ? getModelPolicy(pickedId)?.engineId : undefined;
    if (shouldBlockBoardQuestions(studentProfile?.student_class, question, '', studentProfile?.education_type)) return jsonResponse({ error: 'board_questions_not_available' }, 403);

    const content: Array<
      | { type: "input_text"; text: string }
      | { type: "input_image"; image_url: string; detail: "auto" }
    > = [{
      type: "input_text",
      text: question || "ছবিতে থাকা SSC প্রশ্নটি পড়ে বাংলায় ধাপে ধাপে সমাধান করো।",
    }];
    for (const image of images) content.push({ type: "input_image", image_url: image, detail: "auto" });

    const request = {
      model: "openai/gpt-6-astra",
      instructions: [
        READABLE_MARKDOWN_STYLE,
        buildStudentLearningContext(studentProfile?.student_class, studentProfile?.education_type),
        "তুমি SSC Master AI, বাংলাদেশের SSC শিক্ষার্থীদের শিক্ষক।",
        "প্রশ্নের উত্তর বাংলায় ধাপে ধাপে দাও। প্রথমে কী জানতে চাওয়া হয়েছে বলো, তারপর দরকারি ধারণা বা সূত্র, সমাধানের ধাপ, এবং শেষে স্পষ্ট উত্তর দাও।",
        "গণিত সাধারণ লেখা ও প্রচলিত চিহ্নে বোঝাও; LaTeX ব্যবহার কোরো না।",
        "ছবি অস্পষ্ট হলে অনুমান না করে কোন অংশটি পরিষ্কার নয় তা জানাও।",
        "আগে প্রশ্নটি ঠিকভাবে বোঝো, তারপর শিক্ষামূলক ব্যাখ্যা দাও; গোপন chain-of-thought নয়, শিক্ষার্থীর বোঝার উপযোগী পরিষ্কার ও বিস্তারিত ধাপ দাও এবং শেষে উত্তর মিলিয়ে দেখো।",
      ].join("\n"),
      input: [{ role: "user", content }],
    } satisfies ResponsesRequest;

    const answerWithBackup = async () => {
      const fallbackAnswer = await generateGeminiText([
        { role: "system", content: request.instructions },
        {
          role: "user",
          content: content.map((part) => part.type === "input_text"
            ? { type: "text" as const, text: part.text }
            : { type: "image_url" as const, image_url: { url: part.image_url } }),
        },
      ], req.signal);
      if (!fallbackAnswer) return jsonResponse({ error: "empty_answer" }, 502);
      return jsonResponse({ answer: fallbackAnswer, incomplete: false });
    };
    // Lovable AI just reported finished credits: skip the wasted attempt and answer from the backup at once.
    if (gatewayOnCooldown(geminiConfigured())) return await answerWithBackup();
    let result: Awaited<ReturnType<typeof generateResponse>>;
    try {
      // The model the student picked answers; with no pick the solver keeps its strongest default.
      result = pickedEngine === "openai/gpt-5.6-terra" ? await generateResponse({ ...request, model: "openai/gpt-5.6-terra" })
        : pickedEngine === "openai/gpt-5.6-sol" ? await generateResponse({ ...request, model: "openai/gpt-5.6-sol" })
        : pickedEngine === "openai/gpt-5.5" ? await generateResponse({ ...request, model: "openai/gpt-5.5" })
        : await generateResponse(request);
    } catch (gatewayError) {
      // Lovable AI refused (credits, limit or outage): answer from the owner's Gemini key.
      if (!(gatewayError instanceof GatewayError) || gatewayError.httpStatus === 403 || !geminiConfigured()) throw gatewayError;
      console.error("Question solver Gateway failure, using Gemini", { code: gatewayError.code, httpStatus: gatewayError.httpStatus });
      if (gatewayError instanceof PaymentRequiredError) noteGatewayOutOfCredits();
      return await answerWithBackup();
    }
    const answer = result.output.flatMap((item) =>
      item.type === "message"
        ? item.content.flatMap((part) => part.type === "output_text" ? [part.text] : [])
        : []
    ).join("\n").trim();

    if (!answer) return jsonResponse({ error: "empty_answer" }, 502);
    return jsonResponse({ answer, incomplete: result.status === "incomplete" });
  } catch (error) {
    if (error instanceof AiChatError) return jsonResponse({ error: error.code === "rate_limited" ? "rate_limited" : "ai_unavailable" }, error.status);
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