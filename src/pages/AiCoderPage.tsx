import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Code2, Sparkles, ChevronRight, Search } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";
import { CODE_PROMPTS, CODE_TOPICS, CODE_LEVELS } from "@/data/codePrompts";

/* A–Z Coding Academy curriculum */
const LEARN: { level: string; emoji: string; items: string[] }[] = [
  {
    level: "Level 1 — Beginner (একদম শূন্য থেকে)",
    emoji: "🌱",
    items: [
      "প্রোগ্রামিং কী, কীভাবে কম্পিউটার কোড বোঝে",
      "কোন ভাষা দিয়ে শুরু করব (Python / JavaScript)",
      "Variable, Data Type, Input–Output",
      "Operator ও Expression",
      "If–Else, Switch (শর্ত)",
      "Loop: for, while, nested loop",
      "Function ও Parameter",
      "Array / List ও String",
      "প্রথম ১০টি ছোট প্রজেক্ট (ক্যালকুলেটর, গেস গেম)",
    ],
  },
  {
    level: "Level 2 — Intermediate",
    emoji: "🚀",
    items: [
      "Object Oriented Programming (Class, Object, Inheritance)",
      "Error Handling ও Debugging",
      "File Read/Write",
      "Data Structure: Stack, Queue, Linked List, Tree",
      "Algorithm: Searching, Sorting, Recursion",
      "Time Complexity (Big-O) সহজ ভাষায়",
      "Git ও GitHub A–Z",
      "API কী, JSON, HTTP Request",
      "Database: SQL basics, CRUD",
    ],
  },
  {
    level: "Level 3 — Web Development",
    emoji: "🌐",
    items: [
      "HTML5 A–Z",
      "CSS3 + Flexbox + Grid + Responsive",
      "Tailwind CSS",
      "JavaScript DOM ও Event",
      "React: Component, Props, State, Hooks",
      "Router, Form, API Integration",
      "Backend: Node.js / Supabase / REST API",
      "Authentication ও Security",
      "Deploy (Vercel / Netlify)",
    ],
  },
  {
    level: "Level 4 — App Development",
    emoji: "📱",
    items: [
      "Mobile App ধারণা ও UI/UX",
      "React Native / Flutter শুরু",
      "Screen, Navigation, State Management",
      "Local Storage ও Database",
      "Push Notification ও Camera",
      "Play Store এ App পাবলিশ",
    ],
  },
  {
    level: "Level 5 — Pro & Career",
    emoji: "🏆",
    items: [
      "Clean Code ও Best Practice",
      "Testing (Unit, Integration)",
      "System Design বেসিক",
      "AI দিয়ে দ্রুত কোড লেখা",
      "Portfolio ও GitHub প্রোফাইল",
      "Interview প্রশ্ন ও Problem Solving",
      "Freelancing দিয়ে কোডিং আয়",
    ],
  },
];

const BUILD: { title: string; desc: string; prompt: string; emoji: string }[] = [
  { emoji: "🧩", title: "কোড লিখে দাও", desc: "যা চাও বলো — সম্পূর্ণ কোড বানিয়ে দেবে", prompt: "আমি একটা প্রোগ্রাম বানাতে চাই। ধাপে ধাপে সম্পূর্ণ কোড লিখে দাও এবং প্রতিটি লাইন বাংলায় বুঝিয়ে দাও। আমার আইডিয়া: " },
  { emoji: "🐞", title: "Bug ঠিক করো", desc: "কোড পেস্ট করো, ভুল ধরিয়ে ফিক্স করে দেবে", prompt: "আমার কোডে সমস্যা হচ্ছে। ভুল ধরিয়ে দাও, কারণ ব্যাখ্যা করো এবং ঠিক করা কোড দাও। কোড: " },
  { emoji: "📖", title: "কোড বুঝিয়ে দাও", desc: "লাইন-বাই-লাইন ব্যাখ্যা", prompt: "এই কোডটা লাইন বাই লাইন বাংলায় বুঝিয়ে দাও: " },
  { emoji: "⚡", title: "Optimize করো", desc: "দ্রুত ও পরিষ্কার কোডে রূপান্তর", prompt: "এই কোড অপটিমাইজ ও ক্লিন করে দাও, কেন ভালো হলো ব্যাখ্যা করো: " },
  { emoji: "🌐", title: "Website বানাও", desc: "সম্পূর্ণ HTML/CSS/JS বা React সাইট", prompt: "আমার জন্য একটা সম্পূর্ণ ওয়েবসাইট বানিয়ে দাও (HTML+CSS+JS সহ ফুল কোড)। সাইটের ধরন: " },
  { emoji: "📱", title: "App বানাও", desc: "মোবাইল অ্যাপের ফুল স্ট্রাকচার", prompt: "আমার জন্য একটা মোবাইল অ্যাপের ফুল কোড স্ট্রাকচার বানাও (React Native)। অ্যাপ আইডিয়া: " },
  { emoji: "🗄️", title: "Database Design", desc: "টেবিল, রিলেশন ও SQL", prompt: "আমার প্রজেক্টের জন্য ডাটাবেস ডিজাইন ও SQL লিখে দাও। প্রজেক্ট: " },
  { emoji: "🧠", title: "Project Idea", desc: "লেভেল অনুযায়ী প্রজেক্ট আইডিয়া", prompt: "আমার লেভেল অনুযায়ী ১০টি প্রজেক্ট আইডিয়া দাও, প্রতিটির ফিচার লিস্ট সহ। আমার লেভেল: " },
];

const SAMPLES: string[] = [
  "Python দিয়ে একটা calculator বানাও, প্রতিটি লাইন বাংলায় ব্যাখ্যা করো।",
  "React + Tailwind দিয়ে একটা To-Do App এর ফুল কোড দাও।",
  "এই কোডের bug ধরো ও ঠিক করা ভার্সন দাও: (এখানে কোড পেস্ট করো)",
  "SSC ছাত্রদের জন্য একটা কুইজ ওয়েবসাইট বানাও (HTML+CSS+JS)।",
  "Big-O complexity একদম সহজ বাংলায় উদাহরণসহ বুঝিয়ে দাও।",
];


const AiCoderPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const builder = searchParams.get("builder") || "";
  const sessionId = searchParams.get("session") || "";
  const { requireAccess } = useTrial();
  const [tab, setTab] = useState<"learn" | "build">(builder ? "build" : "learn");
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<(typeof CODE_TOPICS)[number]>("All");
  const [level, setLevel] = useState<(typeof CODE_LEVELS)[number]>("All");

  useEffect(() => {
    if (builder) setTab("build");
  }, [builder]);

  const libPrompts = useMemo(
    () =>
      CODE_PROMPTS.filter(
        (p) =>
          (topic === "All" || p.topic === topic) &&
          (level === "All" || p.level === level) &&
          (!q.trim() || p.title.toLowerCase().includes(q.toLowerCase()) || p.prompt.toLowerCase().includes(q.toLowerCase())),
      ),
    [topic, level, q],
  );

  const ask = (text: string) => {
    if (!requireAccess()) return;
    const builderPrefix = builder === "website"
      ? "Build a complete website from this brief. Include runnable code and explain the structure."
      : builder === "app"
        ? "Design and implement an app from this brief. Explain the screens, data flow, and runnable code."
        : builder === "project"
          ? "Help me plan and build a complete software project from this brief, including features, architecture, and runnable code."
          : "";
    const prompt = builderPrefix ? `${builderPrefix}\n\n${text}` : text;
    const params = new URLSearchParams({ mode: "coder", q: prompt });
    if (sessionId) params.set("session", sessionId);
    navigate(`/chat?${params.toString()}`);
  };

  const builderLabels: Record<string, string> = { project: "Project Builder", website: "Website Builder", app: "App Builder" };
  const scopedBuilds = builder === "website"
    ? BUILD.filter((item) => item.title === "Website বানাও")
    : builder === "app"
      ? BUILD.filter((item) => item.title === "App বানাও")
      : builder === "project"
        ? BUILD.filter((item) => ["কোড লিখে দাও", "Database Design", "Project Idea"].includes(item.title))
        : BUILD;

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> ফিরে যাও
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">👨‍💻 {builderLabels[builder] || "AI Coder"}</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">{builder ? "Describe your build and continue with the existing AI coding chat." : "কোডিং শেখো ও AI দিয়ে কোড বানাও — একদম A থেকে Z"}</p>
      </div>

      <div className="px-5 -mt-4 space-y-4">
        {/* Onboarding */}
        <div className="rainbow-border rounded-2xl p-4">
          <p className="text-xs font-bold text-foreground">🚀 শুরু করার ৩ ধাপ</p>
          <ol className="mt-2 space-y-1 text-[11px] text-muted-foreground list-decimal list-inside">
            <li><b className="text-foreground">কোডিং শিখো</b> — লেভেল বেছে টপিকে ক্লিক করো, AI A–Z বাংলায় শেখাবে।</li>
            <li><b className="text-foreground">কোডিং বানাও</b> — আইডিয়া লিখো, AI ফুল কোড বানিয়ে দেবে।</li>
            <li><b className="text-foreground">Review</b> — উত্তরের নিচে Review চাপলে AI নিজের কোড যাচাই করে উন্নত ভার্সন দেবে।</li>
          </ol>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setTab("learn")}
            className={`rainbow-border rounded-2xl p-4 text-center ${tab === "learn" ? "ring-2 ring-primary" : ""}`}>
            <Code2 className="w-6 h-6 mx-auto text-primary" />
            <p className="text-xs font-bold mt-1.5">১) কোডিং শিখো</p>
          </button>
          <button onClick={() => setTab("build")}
            className={`rainbow-border rounded-2xl p-4 text-center ${tab === "build" ? "ring-2 ring-primary" : ""}`}>
            <Sparkles className="w-6 h-6 mx-auto text-primary" />
            <p className="text-xs font-bold mt-1.5">২) কোডিং বানাও (AI)</p>
          </button>
        </div>

        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && q.trim() && ask(q)}
            placeholder={builder ? `Describe your ${builder}...` : "যেকোনো কোডিং প্রশ্ন লিখো..."}
            className="flex-1 bg-transparent text-sm outline-none text-foreground"
          />
        </div>

        {/* Prompt library with topic + level filter */}
        <div className="rainbow-border rounded-2xl p-4">
          <p className="text-xs font-bold text-foreground mb-2">💡 Prompt Library ({libPrompts.length})</p>

          <div className="flex gap-1.5 overflow-x-auto pb-1.5 -mx-1 px-1">
            {CODE_TOPICS.map((tp) => (
              <button key={tp} onClick={() => setTopic(tp)}
                className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full border ${topic === tp ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border text-foreground"}`}>
                {tp}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">
            {CODE_LEVELS.map((lv) => (
              <button key={lv} onClick={() => setLevel(lv)}
                className={`shrink-0 text-[10px] px-2.5 py-1 rounded-full border ${level === lv ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border text-foreground"}`}>
                {lv}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {libPrompts.map((p) => (
              <button key={p.id} onClick={() => ask(p.prompt)}
                className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold text-foreground">{p.title}</span>
                  <span className="block text-[10px] text-muted-foreground truncate">{p.prompt}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </button>
            ))}
            {libPrompts.length === 0 && (
              <p className="text-[11px] text-muted-foreground text-center py-3">এই ফিল্টারে কিছু নেই।</p>
            )}
          </div>

          <p className="text-[10px] font-bold text-foreground mt-3 mb-1.5">⭐ Quick Samples</p>
          <div className="space-y-1.5">
            {SAMPLES.map((s) => (
              <button key={s} onClick={() => ask(s)}
                className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <span className="text-[11px] text-foreground">{s}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </button>
            ))}
          </div>
        </div>




        {tab === "learn" ? (
          <div className="space-y-4 pb-4">
            {LEARN.map((sec, si) => (
              <motion.div key={sec.level} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: si * 0.05 }} className="rainbow-border rounded-2xl p-4">
                <h3 className="text-sm font-bold text-foreground mb-2">{sec.emoji} {sec.level}</h3>
                <div className="space-y-1.5">
                  {sec.items.map((it) => (
                    <button key={it} onClick={() => ask(`"${it}" — এই টপিকটা একদম শূন্য থেকে A–Z বাংলায় শেখাও, উদাহরণ কোড ও ছোট প্র্যাকটিস টাস্ক সহ।`)}
                      className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                      <span className="text-[12px] text-foreground">{it}</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-4">
            {scopedBuilds.map((b, i) => (
              <motion.button key={b.title} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }} onClick={() => ask(b.prompt)}
                className="rainbow-border rounded-2xl p-3 text-left">
                <span className="text-xl">{b.emoji}</span>
                <p className="text-[12px] font-bold text-foreground mt-1">{b.title}</p>
                <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{b.desc}</p>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default AiCoderPage;
