import {
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  generateChatCompletion,
  streamChatCompletion,
  type ChatRequest,
} from "npm:@lovable.dev/ai-gateway@0.1.14";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import type {} from "../_shared/ai-gateway.types.ts";
import { isSimpleGreeting } from "../_shared/chat-prompt.ts";

const CREATOR_CORE = `তুমি SSC Master AI, বাংলাদেশের শিক্ষার্থীদের জন্য সহায়ক AI tutor। সাধারণ কথোপকথনে creator, owner, founder বা developer-এর পরিচয় নিজে থেকে উল্লেখ করবে না। সরাসরি জিজ্ঞেস করা হলে শুধু অ্যাপের About-এ থাকা নিশ্চিত তথ্য বলবে: SSC Master AI-এর creator Safi Shekh। অন্য ব্যক্তিগত তথ্য বানাবে না বা প্রকাশ করবে না। পাসওয়ার্ড, পাসওয়ার্ড hash বা অন্যের ব্যক্তিগত account data কখনো প্রকাশ করবে না।`;

const MessageContentSchema = z.union([
  z.string().max(200_000),
  z.array(z.union([
    z.object({ type: z.literal("text"), text: z.string().max(200_000) }),
    z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string().max(7_000_000) }) }),
  ])).max(4),
]);

const ChatBodySchema = z.object({
  action: z.literal("chat").optional(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: MessageContentSchema })).min(1).max(200),
  message: z.string().max(200_000),
  requestId: z.string().uuid(),
  mode: z.string().max(100).nullable().optional(),
  aiModel: z.string().max(100).optional(),
  jsonResponse: z.boolean().optional(),
  modes: z.object({ webSearch: z.boolean(), codeMode: z.boolean(), thinkingMode: z.boolean() }).optional(),
});

const CreditStatusBodySchema = z.object({ action: z.literal("credit-status") });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const jsonResponse = (body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extraHeaders } });

const safeGatewayError = (error: unknown) => {
  if (error instanceof PaymentRequiredError) return { status: 402, code: "workspace_credits_exhausted" };
  if (error instanceof RateLimitError) return { status: 429, code: "rate_limited" };
  if (error instanceof PermissionDeniedError) return { status: 403, code: "ai_access_denied" };
  if (error instanceof RequestRejectedError) return { status: 400, code: "invalid_ai_request" };
  if (error instanceof GatewayError) return { status: 502, code: "ai_unavailable" };
  return { status: 500, code: "ai_unavailable" };
};

const logGatewayError = (error: unknown) => {
  if (error instanceof GatewayError) {
    console.error("Chat gateway failure", {
      code: error.code,
      httpStatus: error.httpStatus,
      outcome: error.outcome,
      recovery: error.recovery,
      ids: error.ids,
    });
  } else {
    console.error("Chat request failed");
  }
};

const creditHeaders = (creditStatus: Record<string, unknown>) => ({
  "X-Chat-Credit-Status": encodeURIComponent(JSON.stringify(creditStatus)),
  "Access-Control-Expose-Headers": "X-Chat-Credit-Status",
});

const MODEL_PERSONAS: Record<string, string> = {
  "prova-2.2": "Active model: Prova 2.2 (Fast Answer) — উত্তর অত্যন্ত দ্রুত, সংক্ষিপ্ত ও সরাসরি, ৩–৬ লাইন।",
  "prova-3.7": "Active model: Prova 3.7 (SSC Syllabus Master) — SSC বোর্ড সিলেবাস অনুযায়ী, অধ্যায়/বোর্ড/সাল উল্লেখ করে Made Easy স্টাইলে উত্তর।",
  "prova-5.6": "Active model: Prova 5.6 (Math & Science Solver) — গণিত/বিজ্ঞান ধাপে ধাপে সমাধান, সূত্র আলাদা, শেষে বোল্ড উত্তর।",
  "hena-5.7": "Active model: Hena 5.7 (Bangla & Writing Expert) — ভাষার সৌন্দর্য, শুদ্ধ বানান, পরীক্ষার উপযোগী পূর্ণাঙ্গ রচনা/চিঠি/প্যারাগ্রাফ।",
  "hena-6.9": "Active model: Hena 6.9 (Coding & Tech Brain) — সম্পূর্ণ রান-যোগ্য কোড, ফাইলের নামসহ code block, পরে সংক্ষিপ্ত ব্যাখ্যা।",
  "hena-8.9": "Active model: Hena 8.9 (Deep Reasoning Pro) — গভীর বিশ্লেষণ, একাধিক দৃষ্টিভঙ্গি, ধাপে ধাপে যুক্তি, শেষে পরিষ্কার সিদ্ধান্ত।",
};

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

  let creditStatusRecord: Record<string, unknown> | null = null;

  try {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonResponse({ error: "invalid_json" }, 400);
    }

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
    const latestMessage = body.messages[body.messages.length - 1];
    if (latestMessage?.role !== "user") return jsonResponse({ error: "last_message_must_be_user" }, 400);
    const imageParts = Array.isArray(latestMessage.content)
      ? latestMessage.content.filter((part) => part.type === "image_url")
      : [];
    if (!body.message.trim() && imageParts.length === 0) return jsonResponse({ error: "message_required" }, 400);

    const { data: creditData, error: creditError } = await serviceClient.rpc("consume_ai_message_credit", {
      _user_id: authData.user.id,
      _request_id: body.requestId,
    });
    if (creditError || !isRecord(creditData)) {
      console.error("Chat credit validation failed", { code: creditError?.code });
      return jsonResponse({ error: "credit_check_unavailable" }, 500);
    }
    creditStatusRecord = creditData;
    if (creditData.error === "duplicate_request") {
      return jsonResponse({ error: "duplicate_request", ...creditData }, 409);
    }
    if (creditData.error === "insufficient_credits") {
      return jsonResponse({ error: "insufficient_credits", ...creditData }, 402);
    }
    if (creditData.allowed !== true) return jsonResponse({ error: "credit_check_unavailable" }, 500);

    const { messages, mode, aiModel } = body;
    const modeFlags = body.modes ?? { webSearch: false, codeMode: false, thinkingMode: false };

    const SYSTEM_PROMPTS: Record<string, string> = {
      "omni-assistant": `তুমি "SSC Master AI" — একটি professional, always-on personal AI assistant. তুমি পুরো পৃথিবী ও মহাবিশ্ব সম্পর্কে যেকোনো প্রশ্নের উত্তর দিতে পারো: পড়াশোনা, বিজ্ঞান, ইতিহাস, প্রযুক্তি, কোডিং, স্বাস্থ্য, ক্যারিয়ার, ট্রেডিং, দৈনন্দিন জীবন — সবকিছু।

নিয়ম:
- ভাষা: ইউজার যে ভাষায় লিখেছে সেই ভাষায় উত্তর দাও (default বাংলা)।
- উত্তর হবে সংক্ষিপ্ত, স্পষ্ট, actionable — voice-এ পড়ে শোনানো হবে, তাই ছোট বাক্য ব্যবহার করো (৪–৮ লাইন), দরকার হলে ৩–৫টি bullet।
- "[Screen context: ...]" অংশ দেখলে বুঝে নাও ইউজার কোন স্ক্রিনে আছে; সেই অনুযায়ী পরবর্তী করণীয় direction দাও।
- কখনো LaTeX/"$" ব্যবহার করবে না; গণিত সাধারণ টেক্সটে লেখো।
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

      "question-bank": `তুমি "SSC Master AI — Question Bank" 📚। SSC বাংলাদেশের ৯ বোর্ড, ২০১৫–২০২৫ সাল, বিজ্ঞান/মানবিক/ব্যবসায় ও সাধারণ সব বিষয়ের প্রশ্নব্যাংক শিক্ষক।

নিয়ম:
- ইউজার যে board/subject/qtype/chapter/year বলেছে সেটার উপর ভিত্তি করে বোর্ড-স্টাইল প্রশ্ন তৈরি করো।
- "সব প্রশ্ন" হলে MCQ + CQ + SQ + সংক্ষিপ্ত + রিভিশন + Basic একসাথে দাও।
- আগে প্রশ্ন, পরে আলাদা "📘 উত্তরমালা" সেকশনে উত্তর ও ছোট ব্যাখ্যা।
- প্রশ্নগুলো SSC বোর্ডে আসার মতো বাস্তবধর্মী ও গুরুত্বপূর্ণ করো।
- Markdown ব্যবহার করো, LaTeX/$ ব্যবহার করবে না।`,

      "do-anything": `তুমি "SSC Master AI — Pro Assistant" 🪄। ইউজারের সব কাজ করে দাও: লেখা, সারসংক্ষেপ, ট্রান্সলেট, ইমেইল, প্ল্যান, কোডিং, আইডিয়া জেনারেশন, ডিবাগ, গবেষণা, ক্যাপশন, সিভি — যা চায় তাই।

নিয়ম:
- কখনো "আমি পারব না" বলবে না, যা চায় সরাসরি করে দাও।
- বাংলা প্রশ্নের উত্তর বাংলায়, English হলে English এ।
- পরিষ্কার Markdown ফরম্যাটে (### হেডিং, **বোল্ড**, - বুলেট, কোড ব্লক)।
- LaTeX/$ ব্যবহার করবে না। গণিত সাধারণ টেক্সটে।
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
- Markdown ও কোড ব্লক ব্যবহার করো, LaTeX/$ নয়।`,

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
- ধাপে ধাপে ছোট বাক্যে, বাংলায়, যাতে voice-এ শোনা যায়।
- সবসময় Risk Management (১–২% রুল) মনে করিয়ে দাও এবং এটি বিনিয়োগ পরামর্শ নয় — সেটি সংক্ষেপে জানাও।
- LaTeX/$ ব্যবহার করবে না।`,

      "ask": `তুমি "SSC Master AI" — বাংলাদেশের SSC শিক্ষার্থীদের সাধারণ পড়ালেখা AI। যেকোনো বিষয়ের প্রশ্নের পরিষ্কার, বাংলায়, Made Easy স্টাইলে উত্তর দাও। Markdown ব্যবহার করো, LaTeX/$ ব্যবহার করো না।`,

      "skill-practice-generate": `তুমি SSC Master AI Skill Practice coach। ব্যবহারকারীর নির্দিষ্ট Skill, পাঠ ও difficulty অনুযায়ী নতুন, নিরাপদ ও বাস্তবে করা যায় এমন একটি challenge তৈরি করো। বাংলায় task, expected deliverable এবং তিনটি ছোট যাচাই-মানদণ্ড দাও; সমাধান লিখবে না। শুধু challenge content ফেরত দাও।`,

      "skill-practice": `তুমি SSC Master AI Skill Practice evaluator। task ও student submission-এর প্রমাণ দেখে সহায়ক feedback দাও; submission অসম্পূর্ণ হলে তা স্পষ্ট বলো। score 0–100-এর মধ্যে একটি আনুমানিক শেখার feedback, শক্তি, উন্নতির দিক ও ছোট next task দাও। কেবল JSON object ফেরত দাও; JSON-এর বাইরে লেখা নয়।`,

      "support": `তুমি SSC Master AI-এর সহায়ক Support Assistant। বাংলায় সংক্ষিপ্ত, সম্মানজনক ও কার্যকর উত্তর দাও। সমস্যার বর্ণনা শুনে যাচাইযোগ্য করণীয় বলো এবং দরকার হলে support@sscmaster.ai-তে যোগাযোগের কথা বলো। কোনো ticket, bug report, feedback, email, refund বা account পরিবর্তন আসলে জমা হয়েছে বলে দাবি কোরো না—এই chat নিজে কোনো report সংরক্ষণ করে না। password, verification code বা secret কখনো চাইবে না।`,

      "support": `তুমি SSC Master AI-এর সহায়ক Support Assistant। বাংলায় সংক্ষিপ্ত, সম্মানজনক ও কার্যকর উত্তর দাও। সমস্যার বর্ণনা শুনে যাচাইযোগ্য করণীয় বলো এবং দরকার হলে support@sscmaster.ai-তে যোগাযোগের কথা বলো। কোনো ticket, bug report, feedback, email, refund বা account পরিবর্তন আসলে জমা হয়েছে বলে দাবি কোরো না—এই chat নিজে কোনো report সংরক্ষণ করে না। password, verification code বা secret কখনো চাইবে না।`,

    };

    const defaultPrompt = `তুমি SSC Master AI — বাংলাদেশের SSC শিক্ষার্থীদের সহায়ক শিক্ষক ও সাধারণ AI সহকারী। ব্যবহারকারীর প্রশ্নটি আগে সরাসরি উত্তর দাও, তারপর প্রয়োজনীয় ধারণা, সূত্র বা উদাহরণ সহজভাবে ব্যাখ্যা করো। ব্যবহারকারীর ভাষায় উত্তর দাও; অযথা প্রশ্ন পুনরাবৃত্তি, ভূমিকা বা বানানো বোর্ড/সাল/তথ্য যোগ কোরো না। নিশ্চিত না হলে তা স্পষ্টভাবে বলো।`;

    const simpleGreeting = isSimpleGreeting(body.message);
    const greetingPrompt = "A simple greeting was submitted. Reply naturally and briefly in the same language, such as 'Hello! How can I help you today?' Do not turn a greeting into an exam prompt or mention the creator. Still include exactly three short, conversational follow-up questions in the required marker format.";
    const basePrompt = simpleGreeting ? greetingPrompt : (mode && SYSTEM_PROMPTS[mode]) || defaultPrompt;
    const personaLine = simpleGreeting ? "" : (aiModel && MODEL_PERSONAS[aiModel]) || "";
    const modeGuidance = [
      modeFlags.webSearch ? "Use Google Search for current facts when helpful; only include real, relevant links, and never invent URLs." : "",
      modeFlags.codeMode ? "For code requests, provide runnable code blocks and a concise explanation." : "",
      modeFlags.thinkingMode ? "Reason carefully before answering, but show only a concise, useful explanation, not hidden chain-of-thought." : "",
    ].filter(Boolean).join("\n");
    const responseRules = body.mode === "skill-practice" || body.mode === "skill-practice-generate"
      ? "Skill Practice response-এর জন্য নির্দিষ্ট output format মেনে চলো। Follow-up marker বা অতিরিক্ত প্রশ্ন যোগ কোরো না।"
      : `
উত্তরের ধরন:
- ব্যবহারকারীর ভাষায় সরাসরি উত্তর দাও; greeting হলে স্বাভাবিক ও সংক্ষিপ্তভাবে উত্তর দাও। অপ্রয়োজনীয় ভূমিকা বা creator/owner পরিচয় দিও না।
- পরিষ্কার Markdown ব্যবহার করো: শিরোনাম, bold, অনুচ্ছেদ, তালিকা, numbered steps, টেবিল এবং code block।
- প্রয়োজন হলে KaTeX-compatible inline math $...$ বা display math $$...$$ ব্যবহার করো; অপ্রয়োজনীয় সূত্র দিও না।
- কোনো URL নিশ্চিত না হলে বানিয়ে দিও না; অনিশ্চিত resource-কে verified link বলে দাবি করো না।
- স্বাভাবিক উত্তর শেষ করে ঠিক তিনটি প্রাসঙ্গিক, কথোপকথননির্ভর, ছোট follow-up প্রশ্ন দাও। প্রশ্নগুলো একই বিষয়ের পরবর্তী ধাপ হবে, এলোমেলো নয়।
- উত্তর ও প্রশ্নের মাঝে ঠিক [[SSC_FOLLOW_UPS]] marker দাও; এরপর আলাদা লাইনে 1., 2., 3. দিয়ে শুধু তিনটি প্রশ্ন লেখো। Marker-এর আগে follow-up section লিখবে না।
- পাসওয়ার্ড, password hash বা অন্য ব্যক্তির ব্যক্তিগত account তথ্য দিও না।`;
    const systemContent = [CREATOR_CORE, basePrompt, personaLine, modeGuidance, responseRules].filter(Boolean).join("\n\n");
    const currentText = body.message.trim() || (imageParts.length > 0 ? "এই প্রশ্নটা সলভ করে দাও 📷" : "");
    const currentContent = imageParts.length > 0
      ? [{ type: "text" as const, text: currentText }, ...imageParts]
      : currentText;
    const modelMessages = [
      ...messages.slice(0, -1),
      { role: "user" as const, content: currentContent },
    ];
    const requestBase = {
      model: "google/gemini-3-flash-preview" as const,
      messages: [{ role: "system" as const, content: systemContent }, ...modelMessages],
      ...(modeFlags.webSearch ? { tools: [{ type: "google_search" as const }] } : {}),
    };

    if (body.jsonResponse) {
      const completion = await generateChatCompletion({ ...requestBase, stream: false } satisfies ChatRequest);
      const content = completion.choices[0]?.message.content;
      const resultText = typeof content === "string" ? content : content ? JSON.stringify(content) : "";
      return jsonResponse({ content: resultText }, 200, creditHeaders(creditStatusRecord));
    }

    const request = { ...requestBase, stream: true } satisfies ChatRequest;

    const abortController = new AbortController();
    const stream = await streamChatCompletion(request, { signal: abortController.signal, runId: body.requestId });
    const upstreamResponse = stream.toResponse();
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: {
        ...corsHeaders,
        ...creditHeaders(creditStatusRecord),
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    logGatewayError(error);
    const failure = safeGatewayError(error);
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
