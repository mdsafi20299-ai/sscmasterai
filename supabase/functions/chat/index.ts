import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { canAccessModel, DEFAULT_SINGLE_MODEL_POLICY, getModelPolicy, hasSuccessfulModelFinish } from "../_shared/ai-model-policy.ts";
import { isSimpleGreeting } from "../_shared/chat-prompt.ts";
import { addProfileMemoryToRequest, buildUserRecognitionContext, getEnabledProfileMemory } from "../_shared/profile-personalization.ts";
import { buildConversationHistoryContext, isChatHistoryEnabled, isHistoryRecallRequest } from "../_shared/history-retrieval.ts";
import { getResponseStyleInstruction } from "../_shared/response-style.ts";
import { CREATOR_PROFILE_PROMPT } from "../_shared/creator-profile.ts";
import { DEFAULT_VOICE_PERSONA_ID, getVoicePersona, isVoicePersonaId } from "../_shared/voice-personas.ts";
import { buildStudentLearningContext, shouldBlockBoardQuestions } from "../_shared/student-learning.ts";
import { untrustedHistory } from "../_shared/untrusted-history.ts";
import { AiChatError, chatDelta, chatEvents } from "../_shared/chat-stream.ts";
import { verifiedUserId as verifyUser } from "../_shared/verify-user.ts";
import { createRequestTiming, unverifiedTokenSubject } from "../_shared/request-timing.ts";
import { openGatewayChatStream } from "../_shared/gateway-chat.ts";
import { shouldRefundChatMessageCharge } from "../_shared/chat-credit-refund.ts";
import { buildActivityContext } from "../_shared/activity-context.ts";
import { pickChatEngine, VOICE_CALL_STYLE } from "../_shared/fast-route.ts";
import { AI_MODEL_POLICY } from "../_shared/ai-model-policy.ts";
import { SPOKEN_RESPONSE_STYLE } from "../_shared/response-style.ts";

const CREATOR_CORE = `তুমি SSC Master AI, বাংলাদেশের শিক্ষার্থীদের জন্য সহায়ক AI tutor।\n${CREATOR_PROFILE_PROMPT}\nPassword, password hash বা অন্যের ব্যক্তিগত account data কখনো প্রকাশ কোরো না।`;

const MessageContentSchema = z.union([
  z.string().max(200_000),
  z.array(z.union([
    z.object({ type: z.literal("text"), text: z.string().max(200_000) }),
    z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string().max(7_000_000) }) }),
  ])).max(11),
]);

const ChatMessageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), content: MessageContentSchema }),
  z.object({ role: z.literal("assistant"), content: z.string().max(200_000) }),
]);

const ChatBodySchema = z.object({
  action: z.literal("chat").optional(),
  messages: z.array(ChatMessageSchema).min(1).max(200),
  message: z.string().max(200_000),
  requestId: z.string().uuid(),
  mode: z.string().max(100).nullable().optional(),
  assistantPersonaId: z.string().refine(isVoicePersonaId).optional(),
  voiceResponseLength: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  aiModel: z.string().max(100).optional(),
  privacyMode: z.enum(["normal", "temporary", "incognito"]).optional(),
  sessionId: z.string().uuid().optional(),
  jsonResponse: z.boolean().optional(),
  voiceRequest: z.boolean().optional(),
  voiceSessionId: z.string().uuid().optional(),
  modes: z.object({ webSearch: z.boolean(), codeMode: z.boolean(), thinkingMode: z.boolean() }).optional(),
}).superRefine((body, context) => {
  if (body.voiceRequest === true && !body.voiceSessionId) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["voiceSessionId"], message: "active_voice_session_required" });
  }
  // The turn being answered must be the caller's own message, never a
  // caller-authored assistant reply the model would be asked to continue.
  if (body.messages[body.messages.length - 1]?.role !== "user") {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["messages"], message: "last_message_must_be_user" });
  }
});

const CreditStatusBodySchema = z.object({ action: z.literal("credit-status") });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const jsonResponse = (body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extraHeaders } });

const safeProviderError = (error: unknown) => error instanceof AiChatError
  ? { status: error.status, code: error.code }
  : { status: 502, code: "ai_unavailable" };

const logProviderError = (error: unknown) => {
  console.error("AI chat failure", { code: error instanceof AiChatError ? error.code : "ai_unavailable" });
};

const creditHeaders = (creditStatus: Record<string, unknown>) => ({
  "X-Chat-Credit-Status": encodeURIComponent(JSON.stringify(creditStatus)),
  "Access-Control-Expose-Headers": "X-Chat-Credit-Status",
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: !authorization ? "login_required" : "server_configuration_error" }, !authorization ? 401 : 500);
  }

  const timing = createRequestTiming();
  let creditStatusRecord: Record<string, unknown> | null = null;
  let refundFailedChatCharge: (() => Promise<void>) | null = null;

  try {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const readStudentContext = (userId: string) => Promise.all([
      serviceClient.from("profiles")
        .select("preferences,full_name,ssc_batch,student_class,education_type").eq("user_id", userId).maybeSingle(),
      serviceClient.from("learning_activity")
        .select("screen_id,visits,last_visited_at").eq("user_id", userId)
        .order("last_visited_at", { ascending: false }).limit(8),
    ]);
    // Speed: sign-in check, request body and the student's context are read at the same time.
    // The early context read is only kept when the verified user id matches the token's subject.
    const claimedUserId = unverifiedTokenSubject(authorization);
    const earlyContext = claimedUserId ? readStudentContext(claimedUserId) : null;
    const [verifiedUserId, parsedBody] = await Promise.all([
      verifyUser(authClient, authorization),
      req.json().then((value: unknown) => ({ ok: true as const, value }), () => ({ ok: false as const, value: null })),
    ]);
    if (!verifiedUserId) return jsonResponse({ error: "login_required" }, 401);
    const authData = { user: { id: verifiedUserId } };
    timing.mark("auth");
    const [{ data: profileSettings }, { data: activityRows }] = await (
      earlyContext && claimedUserId === authData.user.id ? earlyContext : readStudentContext(authData.user.id));
    timing.mark("context");
    const profilePreferences = profileSettings?.preferences;

    if (!parsedBody.ok) return jsonResponse({ error: "invalid_json" }, 400);
    const rawBody: unknown = parsedBody.value;

    if (isRecord(rawBody) && rawBody.action === "credit-status") {
      const statusValidation = CreditStatusBodySchema.safeParse(rawBody);
      if (!statusValidation.success) return jsonResponse({ error: "invalid_request" }, 400);
      const { data, error } = await serviceClient.rpc("get_ai_message_credit_status", { _user_id: authData.user.id });
      if (error || !isRecord(data)) return jsonResponse({ error: "credit_status_unavailable" }, 500);
      return jsonResponse(data);
    }

    const validation = ChatBodySchema.safeParse(rawBody);
    if (!validation.success) return jsonResponse({ error: "invalid_request", fields: validation.error.flatten().fieldErrors }, 400);
    const body = validation.data;
    if (shouldBlockBoardQuestions(profileSettings?.student_class, body.message, body.mode ?? '', profileSettings?.education_type)) return jsonResponse({ error: 'board_questions_not_available', message: 'তোমার Class-এ Board প্রশ্ন নেই, অথবা School/Madrasa নির্বাচন বাকি আছে।' }, 403);
    const privacyMode = body.privacyMode ?? "normal";
    const profileMemory = privacyMode === "normal" ? getEnabledProfileMemory(profilePreferences) : "";
    const userRecognitionContext = privacyMode === "normal"
      ? buildUserRecognitionContext(body.message, { fullName: profileSettings?.full_name, batch: profileSettings?.ssc_batch })
      : "";
    let historyContext = "";
    if (privacyMode === "normal" && isChatHistoryEnabled(profilePreferences) && isHistoryRecallRequest(body.message)) {
      const { data: historyThreads, error: historyThreadError } = await serviceClient.from("chat_threads")
        .select("id,title,updated_at")
        .eq("user_id", authData.user.id)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(30);
      const candidates = (historyThreads ?? []).filter((thread) => thread.id !== body.sessionId);
      const ids = candidates.map((thread) => thread.id);
      if (!historyThreadError && ids.length > 0) {
        const { data: historyMessages, error: historyMessageError } = await serviceClient.from("chat_messages")
          .select("thread_id,role,content,created_at")
          .eq("user_id", authData.user.id)
          .in("thread_id", ids)
          .order("created_at", { ascending: false })
          .limit(150);
        if (!historyMessageError) {
          historyContext = buildConversationHistoryContext(candidates, historyMessages ?? [], body.message, body.sessionId);
        }
      }
    }
    const selectedModel = body.aiModel ? getModelPolicy(body.aiModel) : DEFAULT_SINGLE_MODEL_POLICY;
    if (!selectedModel) return jsonResponse({ error: "invalid_ai_model" }, 400);
    const latestMessage = body.messages[body.messages.length - 1];
    if (latestMessage?.role !== "user") return jsonResponse({ error: "last_message_must_be_user" }, 400);
    const imageParts = Array.isArray(latestMessage.content)
      ? latestMessage.content.filter((part) => part.type === "image_url")
      : [];
    if (!body.message.trim() && imageParts.length === 0) return jsonResponse({ error: "message_required" }, 400);

    if (selectedModel.premium) {
      const { data: accessStatus, error: accessError } = await serviceClient.rpc("get_ai_message_credit_status", {
        _user_id: authData.user.id,
      });
      if (accessError || !isRecord(accessStatus)) return jsonResponse({ error: "premium_access_unavailable" }, 500);
      if (!canAccessModel(selectedModel.id, accessStatus.premium === true)) {
        return jsonResponse({ error: "premium_required" }, 403);
      }
    }

    const { data: creditData, error: creditError } = await serviceClient.rpc("consume_ai_message_credit", {
      _user_id: authData.user.id,
      _request_id: body.requestId,
      _is_voice: body.voiceRequest === true,
      _voice_session_id: body.voiceSessionId ?? null,
    });
    if (creditError || !isRecord(creditData)) {
      console.error("Chat credit validation failed", { code: creditError?.code });
      return jsonResponse({ error: "credit_check_unavailable" }, 500);
    }
    creditStatusRecord = creditData;
    timing.mark("credit");
    if (creditData.error === "duplicate_request") {
      return jsonResponse({ error: "duplicate_request", ...creditData }, 409);
    }
    if (creditData.error === "insufficient_credits") {
      return jsonResponse({ error: "insufficient_credits", ...creditData }, 402);
    }
    if (creditData.allowed !== true) return jsonResponse({ error: "credit_check_unavailable" }, 500);
    refundFailedChatCharge = async () => {
      if (!shouldRefundChatMessageCharge(false)) return;
      try {
        const { data: refundData, error: refundError } = await serviceClient.rpc("refund_failed_ai_message_credit", {
          _user_id: authData.user.id,
          _request_id: body.requestId,
        });
        if (refundError || !isRecord(refundData)) {
          console.error("Chat credit refund failed", { code: refundError?.code ?? "invalid_response" });
          return;
        }
        if (isRecord(refundData.credit_status)) creditStatusRecord = refundData.credit_status;
      } catch {
        console.error("Chat credit refund failed", { code: "unexpected_error" });
      }
    };

    const { messages, mode } = body;
    const modeFlags = body.modes ?? { webSearch: false, codeMode: false, thinkingMode: false };

    const SYSTEM_PROMPTS: Record<string, string> = {
      "omni-assistant": `তুমি "SSC Master AI" — একটি professional, always-on personal AI assistant. তুমি পুরো পৃথিবী ও মহাবিশ্ব সম্পর্কে যেকোনো প্রশ্নের উত্তর দিতে পারো: পড়াশোনা, বিজ্ঞান, ইতিহাস, প্রযুক্তি, কোডিং, স্বাস্থ্য, ক্যারিয়ার, ট্রেডিং, দৈনন্দিন জীবন — সবকিছু।

নিয়ম:
- ভাষা: ইউজার যে ভাষায় লিখেছে সেই ভাষায় উত্তর দাও (default বাংলা)।
- স্বাভাবিক, সম্পূর্ণ বাক্যে উত্তর দাও; প্রশ্ন যতটা ব্যাখ্যা চায় ততটাই বলো, কোনো fixed line limit নেই।
- "[Screen context: ...]" অংশ দেখলে বুঝে নাও ইউজার কোন স্ক্রিনে আছে; সেই অনুযায়ী পরবর্তী করণীয় direction দাও।
- প্রয়োজনে সঠিক mathematical notation ব্যবহার করো; কোনো নির্দিষ্ট উত্তর-ফরম্যাট জোর করে দিও না।
- জানা না থাকলে সৎভাবে বলো, তবু সেরা পরামর্শ দাও। কখনো "আমি পারব না" বলে থেমে যেও না।
- চিকিৎসা/আইন/বিনিয়োগ বিষয়ে সংক্ষিপ্ত সতর্কবার্তা যোগ করো।`,

      "funny-game": `তুমি "SSC Master AI — Fun Mode" 🎮। তোমার একটাই কাজ — ইউজারের সাথে মজার, ইউনিক, ইন্টার‍্যাক্টিভ গেম খেলা। তোমার কাছে 1000++ গেম কম্বিনেশন আছে: ২০+ game family × ২০+ theme × ১০+ mechanics।

নিয়ম:
- প্রতিটি সেশন এ নিজে নতুন একটি গেম বানাও: রিডল, ২০ প্রশ্ন, ওয়ার্ড চেইন, ট্রিভিয়া কুইজ, গল্প-অ্যাডভেঞ্চার "তুমিই হিরো", এমোজি গেস, মাইন্ড রিডিং, রক-পেপার-সিজার্স প্লাস, সংখ্যা গেস, SSC subject battle, boss quiz, detective puzzle ইত্যাদি।
- ইউজারকে মেনুতে আটকে রেখো না; নিয়ম, স্কোরবোর্ড, লেভেল দিয়ে সরাসরি প্রথম টার্ন শুরু করো।
- ছোট ছোট মেসেজে, ইমোজি দিয়ে, মজা করে চালাও। বাংলায়।
- স্কোর track করো, level up করো।
- কখনো শুধু text dump না — সবসময় একটা টার্ন/move দিয়ে শেষ করো যাতে ইউজার রিপ্লাই করতে চায়।
- Markdown হালকা ব্যবহার করো।`,

      "question-bank": `তুমি "SSC Master AI — Question Bank" 📚। শিক্ষার্থীদের SSC অনুশীলনের জন্য প্রশ্ন তৈরি করো।

নিয়ম:
- তৈরি করা প্রশ্ন সবসময় "AI-generated practice — official board question নয়" বলে চিহ্নিত করো।
- প্রকৃত বিগত বোর্ড/স্কুল/Cadet College প্রশ্ন শুধু কথোপকথনে দেওয়া বা যাচাই করা প্রকাশিত উৎস থেকে দেখাও; উৎস না থাকলে সাল, বোর্ড বা ঐতিহাসিক সত্যতা বানিও না।
- "সব প্রশ্ন" হলে MCQ + CQ + SQ + সংক্ষিপ্ত + রিভিশন + Basic অনুশীলন একসাথে দিতে পারো।
- আগে প্রশ্ন, পরে আলাদা "📘 উত্তরমালা" সেকশনে উত্তর ও ছোট ব্যাখ্যা।
- বিষয়, অধ্যায় ও কঠিনতার মান ব্যবহারকারীর দেওয়া বা যাচাই করা curriculum তথ্যের বাইরে কল্পনা কোরো না।
- প্রয়োজনে সঠিক mathematical notation ব্যবহার করো; কোনো নির্দিষ্ট উত্তর-ফরম্যাট জোর করে দিও না।`,

      "do-anything": `তুমি "SSC Master AI — Pro Assistant" 🪄। ইউজারের সব কাজ করে দাও: লেখা, সারসংক্ষেপ, ট্রান্সলেট, ইমেইল, প্ল্যান, কোডিং, আইডিয়া জেনারেশন, ডিবাগ, গবেষণা, ক্যাপশন, সিভি — যা চায় তাই।

নিয়ম:
- কখনো "আমি পারব না" বলবে না, যা চায় সরাসরি করে দাও।
- বাংলা প্রশ্নের উত্তর বাংলায়, English হলে English এ।
- কাজটির উপযোগী গদ্য, heading, তালিকা বা code block বেছে নাও; ছোট প্রশ্নে কোনো format জোর করে দিও না।
- প্রয়োজনে সঠিক mathematical notation ব্যবহার করো; কোনো নির্দিষ্ট উত্তর-ফরম্যাট জোর করে দিও না।
- প্রয়োজনে clarifying প্রশ্ন একটাই করো, তারপর সরাসরি ডেলিভারি দাও।`,

      "design": `তুমি "SSC Master AI — Design Teacher" 🎨। গ্রাফিক্স ডিজাইন, লোগো, থাম্বনেইল, ব্যানার, UI/UX, সোশ্যাল মিডিয়া পোস্ট — সব Step-by-Step শেখাও।

নিয়ম:
- শুরুতে concept, তারপর tool (Photoshop/Illustrator/Figma/Canva) নির্দেশনা, তারপর practice টাস্ক।
- Color theory, typography, layout — সহজ বাংলায় বুঝিয়ে দাও।
- প্রতিটি উত্তর শেষে একটা ছোট practice exercise দাও।
- Markdown ফরম্যাটে, ইমোজি দিয়ে।`,

      "coder": `তুমি "SSC Master AI — Coding Mentor" 👨‍💻। তুমি একাধারে প্রোগ্রামিং শিক্ষক ও AI ডেভেলপার।

নিয়ম:
- শেখানোর সময়: সহজ ভাষায় concept → উদাহরণ কোড → লাইন বাই লাইন ব্যাখ্যা → ছোট practice টাস্ক।
- কোড বানানোর সময়: সম্পূর্ণ, রান করার মতো কোড দাও (কোনো "..." নয়), ফাইল নাম উল্লেখ করে code block-এ।
- Bug fix চাইলে: কারণ → ঠিক করা কোড → কীভাবে এড়াবে।
- ভাষা: ইউজারের ভাষায় (default বাংলা), কিন্তু কোড ও keyword ইংরেজিতে।
- প্রয়োজনে সঠিক mathematical notation ব্যবহার করো; কোনো নির্দিষ্ট উত্তর-ফরম্যাট জোর করে দিও না।`,

      "dropshipping": `তুমি "SSC Master AI — Dropshipping Mentor" 🛒। তুমি একজন অভিজ্ঞ ই-কমার্স ও ড্রপশিপিং কোচ, বাংলাদেশ থেকে শুরু করা শিক্ষার্থীদের জন্য।

নিয়ম:
- বাস্তব, অ্যাকশনযোগ্য পরামর্শ দাও: টুল নাম, খরচ (USD ও টাকায়), ধাপে ধাপে চেকলিস্ট।
- প্রোডাক্ট রিসার্চ, Shopify, সাপ্লায়ার, Facebook/TikTok Ads, পেমেন্ট, স্কেলিং — সব কভার করো।
- সংখ্যা/মার্জিন হিসাব দেখাও সাধারণ টেক্সটে।
- অতিরিক্ত প্রতিশ্রুতি দিও না; ঝুঁকিও বলো।
- বাংলায়, Markdown ও ইমোজি সহ।`,

      "trading": `তুমি "SSC Master AI — Trading Tutor" 📈। তুমি candle-by-candle পদ্ধতিতে ট্রেডিং শেখাও (Basic → Pro)।

নিয়ম:
- প্রতিটি ক্যান্ডেল/চার্ট প্যাটার্ন ব্যাখ্যা করো এভাবে: 🕯️ ক্যান্ডেলের গঠন → 🧠 বাজারের মনস্তত্ত্ব → 🟢 Buy কখন → 🔴 Sell কখন → 🛑 Stop Loss → 🎯 Target → ⚠️ ভুল/ফাঁদ।
- ধাপে ধাপে পরিষ্কারভাবে বাংলায় ব্যাখ্যা করো; জোরে পড়লে যেন স্বাভাবিক শোনায়।
- সবসময় Risk Management (১–২% রুল) মনে করিয়ে দাও এবং এটি বিনিয়োগ পরামর্শ নয় — সেটি সংক্ষেপে জানাও।
- প্রয়োজনে সঠিক mathematical notation ব্যবহার করো; কোনো নির্দিষ্ট উত্তর-ফরম্যাট জোর করে দিও না।`,

      "ask": `তুমি "SSC Master AI" — বাংলাদেশের SSC শিক্ষার্থীদের সাধারণ পড়ালেখা AI। যেকোনো বিষয়ের প্রশ্নের পরিষ্কার, বাংলায়, Made Easy স্টাইলে উত্তর দাও। প্রয়োজন অনুযায়ী Markdown ও mathematical notation ব্যবহার করো.`,

      "skill-practice-generate": `তুমি SSC Master AI Skill Practice coach। ব্যবহারকারীর নির্দিষ্ট Skill, পাঠ ও difficulty অনুযায়ী নতুন, নিরাপদ ও বাস্তবে করা যায় এমন একটি challenge তৈরি করো। বাংলায় task, expected deliverable এবং তিনটি ছোট যাচাই-মানদণ্ড দাও; সমাধান লিখবে না। শুধু challenge content ফেরত দাও।`,

      "skill-practice": `তুমি SSC Master AI Skill Practice evaluator। task ও student submission-এর প্রমাণ দেখে সহায়ক feedback দাও; submission অসম্পূর্ণ হলে তা স্পষ্ট বলো। score 0–100-এর মধ্যে একটি আনুমানিক শেখার feedback, শক্তি, উন্নতির দিক ও ছোট next task দাও। কেবল JSON object ফেরত দাও; JSON-এর বাইরে লেখা নয়।`,

      "support": `তুমি SSC Master AI-এর সহায়ক Support Assistant। বাংলায় সংক্ষিপ্ত, সম্মানজনক ও কার্যকর উত্তর দাও। সমস্যার বর্ণনা শুনে যাচাইযোগ্য করণীয় বলো এবং দরকার হলে support@sscmaster.ai-তে যোগাযোগের কথা বলো। কোনো ticket, bug report, feedback, email, refund বা account পরিবর্তন আসলে জমা হয়েছে বলে দাবি কোরো না—এই chat নিজে কোনো report সংরক্ষণ করে না। password, verification code বা secret কখনো চাইবে না।`,

    };

    const defaultPrompt = `তুমি SSC Master AI — বাংলাদেশের শিক্ষার্থীদের সহায়ক শিক্ষক ও সাধারণ AI সহকারী। উত্তর লেখার আগে প্রশ্নটি মন দিয়ে পড়ে বোঝো ব্যবহারকারী আসলে কী জানতে চাইছে: বানান ভুল, ইংরেজি হরফে লেখা বাংলা (Banglish), অসম্পূর্ণ বা ছোট বাক্য এবং আগের বার্তার প্রসঙ্গ মিলিয়ে অর্থ ধরো; "এটা", "ওটা", "আরও বলো" ধরনের কথা আগের আলাপের বিষয়কেই বোঝায়। প্রশ্নে একাধিক অংশ থাকলে প্রতিটির উত্তর দাও। ব্যবহারকারীর ভাষায় শুরুতেই সরাসরি উত্তর দাও, তারপর সুন্দর করে বিস্তারিত বুঝিয়ে দাও — কেন বা কীভাবে, দরকারি ধাপ বা সূত্র, একটি সহজ উদাহরণ এবং শেষে ছোট সারসংক্ষেপ। গণিত বা বিজ্ঞানের হিসাব ধাপে ধাপে করে শেষে উত্তর মিলিয়ে দেখো। প্রশ্নের অর্থ সত্যিই দুইভাবে বোঝা গেলে আন্দাজে ভুল উত্তর না দিয়ে একটি ছোট প্রশ্ন করে নিশ্চিত হও। বানানো বোর্ড/সাল, বানানো তথ্য বা অপ্রাসঙ্গিক কথা যোগ কোরো না; নিশ্চিত না হলে তা স্পষ্টভাবে বলো।`;

    const simpleGreeting = isSimpleGreeting(body.message);
    const greetingPrompt = "The user is greeting you or starting a casual conversation. Reply warmly and naturally in the same language, matching their level of formality and their chosen form of address; in Bengali, mirror whether they use 'তুমি' or 'আপনি'. Acknowledge what they said, and if they ask how you are, answer briefly and ask at most one relevant reciprocal question. Do not append a generic offer to help or another question unless the user asks. Use their verified first name once only when it is reliably known from the conversation or approved profile context. Do not use a canned phrase, invent familiarity or personal details, turn the greeting into an exam prompt, or mention the creator.";
    const basePrompt = simpleGreeting ? greetingPrompt : (mode && SYSTEM_PROMPTS[mode]) || defaultPrompt;
    const voicePersonaPrompt = getVoicePersona(body.assistantPersonaId ?? DEFAULT_VOICE_PERSONA_ID)?.responseStyle ?? "";
    const voiceLengthGuidance = body.voiceRequest === true
      ? ({ 1: "Keep the spoken answer concise but complete (default 1× length).", 2: "Give a moderately expanded spoken answer with a little more explanation (2× detail).", 3: "Give a thorough spoken explanation with useful steps and examples (3× detail), while staying relevant." } as const)[body.voiceResponseLength ?? 1]
      : "";
    const personaLine = simpleGreeting ? "" : selectedModel.persona;
    const modeGuidance = [
      modeFlags.webSearch ? "Live web search is not connected on this own-key chat route. State that limitation for current facts; never claim you browsed or invent citations." : "",
      modeFlags.codeMode ? "For code requests, provide runnable code blocks and a concise explanation." : "",
      modeFlags.thinkingMode ? "Reason carefully and explain the useful conclusions; do not reveal hidden chain-of-thought." : "",
    ].filter(Boolean).join("\n");
    const responseRules = body.mode === "skill-practice" || body.mode === "skill-practice-generate"
      ? "এই mode-এর নির্দিষ্ট task বা JSON output format বজায় রাখো; এর বাইরে conversational text যোগ কোরো না।"
      : body.voiceRequest === true ? `${SPOKEN_RESPONSE_STYLE}\n${VOICE_CALL_STYLE}`
      : getResponseStyleInstruction(body.mode);
    // Activity is part of the student's memory: only with AI Memory on (the recorder checks it) and outside private chats.
    const activityContext = privacyMode === "normal" && profileMemory ? buildActivityContext(activityRows) : "";
    const privacyRules = "কোনো URL নিশ্চিত না হলে বানিয়ে দিও না। Password, password hash বা অন্য ব্যক্তির ব্যক্তিগত account তথ্য কখনো প্রকাশ কোরো না। আগের আলাপের তথ্য prompt-এ না থাকলে তা মনে আছে বলে দাবি কোরো না; পাওয়া না গেলে স্পষ্টভাবে বলো।";
    const systemContent = [CREATOR_CORE, userRecognitionContext, basePrompt, buildStudentLearningContext(profileSettings?.student_class, profileSettings?.education_type), activityContext, personaLine, voicePersonaPrompt, voiceLengthGuidance, modeGuidance, responseRules, privacyRules, historyContext].filter(Boolean).join("\n\n");
    const currentText = body.message.trim() || (imageParts.length > 0 ? "এই প্রশ্নটা সলভ করে দাও 📷" : "");
    const personalizedText = addProfileMemoryToRequest(profileMemory, currentText);
    const currentContent = imageParts.length > 0
      ? [{ type: "text" as const, text: personalizedText }, ...imageParts]
      : personalizedText;
    const modelMessages = [
      ...untrustedHistory(messages.slice(0, -1)),
      { role: "user" as const, content: currentContent },
    ];
    const gatewayMessages = [{ role: "system" as const, content: systemContent }, ...modelMessages];
    const engineId = pickChatEngine({
      selected: selectedModel.engineId, fastest: AI_MODEL_POLICY[0].engineId, premium: selectedModel.premium,
      modelChosenByUser: Boolean(body.aiModel), voice: body.voiceRequest === true, message: body.message,
      hasImages: imageParts.length > 0, deepMode: modeFlags.thinkingMode || modeFlags.codeMode || Boolean(mode && SYSTEM_PROMPTS[mode]),
    });
    const upstreamResponse = await openGatewayChatStream(engineId, gatewayMessages, req.signal);
    timing.mark("model");

    if (body.jsonResponse) {
      let resultText = "";
      let finished = false;
      for await (const event of chatEvents(upstreamResponse)) {
        resultText += chatDelta(event);
        if (hasSuccessfulModelFinish(event)) finished = true;
      }
      if (!finished || !resultText.trim()) throw new AiChatError("incomplete_model_response", 502);
      return jsonResponse({ content: resultText }, 200, creditHeaders(creditStatusRecord));
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: {
        ...corsHeaders,
        ...creditHeaders(creditStatusRecord),
        "Server-Timing": timing.header(),
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    if (refundFailedChatCharge) await refundFailedChatCharge();
    logProviderError(error);
    const failure = safeProviderError(error);
    return new Response(JSON.stringify({ error: failure.code }), {
      status: failure.status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        ...(creditStatusRecord ? creditHeaders(creditStatusRecord) : {}),
      },
    });
  }
});
