import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Copy, Download, RefreshCw, Sparkles } from "lucide-react";
import SafeMarkdown from "@/components/SafeMarkdown";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { downloadNote, saveNote } from "@/lib/notes";
import { addToAnswerCollection } from "@/lib/answerCollection";
import { getActiveModel } from "@/data/aiModels";

const LANGS = [
  { id: "english", label: "English", flag: "🇬🇧" },
  { id: "arabic", label: "আরবি", flag: "🇸🇦" },
  { id: "hindi", label: "হিন্দি", flag: "🇮🇳" },
  { id: "japanese", label: "জাপানি", flag: "🇯🇵" },
  { id: "korean", label: "কোরিয়ান", flag: "🇰🇷" },
  { id: "chinese", label: "চাইনিজ", flag: "🇨🇳" },
  { id: "french", label: "ফরাসি", flag: "🇫🇷" },
  { id: "german", label: "জার্মান", flag: "🇩🇪" },
  { id: "spanish", label: "স্প্যানিশ", flag: "🇪🇸" },
  { id: "turkish", label: "তুর্কি", flag: "🇹🇷" },
];

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const TOPICS = ["বর্ণমালা", "Basic Vocabulary", "Common Words", "বাক্য গঠন", "উচ্চারণ", "Grammar Basics", "Daily Practice", "Quiz"];

const LanguageLearningPage = () => {
  const navigate = useNavigate();
  const [lang, setLang] = useState<string | null>(null);
  const [level, setLevel] = useState("Beginner");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const generate = async (extra?: string) => {
    setLoading(true);
    setResult("");
    const started = Date.now();
    const langLabel = LANGS.find((l) => l.id === lang)?.label ?? "English";
    const prompt = `আমি একজন SSC শিক্ষার্থী। ${langLabel} ভাষার "${topic}" বিষয়টি ${level} লেভেলে বাংলায় শেখাও। উদাহরণ, উচ্চারণ (বাংলা হরফে), অর্থ ও ছোট প্র্যাকটিস দাও।` + (extra ? `\nঅতিরিক্ত নির্দেশনা: ${extra}` : "");
    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          mode: "ask",
          aiModel: getActiveModel().id,
          messages: [{ role: "user", content: prompt }],
          message: prompt,
          requestId: crypto.randomUUID(),
          jsonResponse: true,
        },
      });
      if (error) throw error;
      const text = typeof data === "string" ? data : data?.content ?? data?.text ?? "";
      const wait = Math.max(0, 5000 - (Date.now() - started));
      setTimeout(() => { setResult(text); setLoading(false); }, wait);
    } catch {
      setLoading(false);
      toast({ title: "সমস্যা হয়েছে", description: "আবার চেষ্টা করো" });
    }
  };

  return (
    <AppLayout>
      <div className="header-dark px-5 pt-7 pb-6 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div>
          <h1 className="text-base font-black text-primary-foreground">Languages Learning</h1>
          <p className="text-[10px] text-primary-foreground/65">পৃথিবীর সব ভাষা — Beginner থেকে Advanced</p>
        </div>
      </div>

      <div className="px-5 -mt-3 space-y-4">
        <div>
          <h2 className="text-xs font-bold text-muted-foreground mb-2">ভাষা বেছে নাও</h2>
          <div className="grid grid-cols-3 gap-2">
            {LANGS.map((l, i) => (
              <motion.button key={l.id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }} onClick={() => setLang(l.id)}
                className={`rounded-2xl p-3 border text-center ${lang === l.id ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
                <span className="text-2xl block">{l.flag}</span>
                <span className="text-[11px] font-bold text-foreground">{l.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {lang && (
          <>
            <div>
              <h2 className="text-xs font-bold text-muted-foreground mb-2">লেভেল</h2>
              <div className="flex gap-2">
                {LEVELS.map((lv) => (
                  <button key={lv} onClick={() => setLevel(lv)}
                    className={`flex-1 rounded-xl py-2 text-[11px] font-bold border ${level === lv ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}>{lv}</button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xs font-bold text-muted-foreground mb-2">টপিক</h2>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <button key={t} onClick={() => setTopic(t)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold border ${topic === t ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}>{t}</button>
                ))}
              </div>
            </div>
            <button onClick={() => generate()} disabled={loading}
              className="w-full gradient-primary text-primary-foreground rounded-2xl py-3 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              {loading ? <><RefreshCw className="w-4 h-4 animate-spin" /> শেখানোর প্রস্তুতি চলছে...</> : <><Sparkles className="w-4 h-4" /> Generate</>}
            </button>
          </>
        )}

        {result && (
          <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-border">
              <span className="text-[11px] font-bold text-muted-foreground">Lesson</span>
              <button onClick={() => { navigator.clipboard.writeText(result); toast({ title: "কপি হয়েছে" }); }}
                className="flex items-center gap-1 text-[11px] font-semibold text-primary"><Copy className="w-3.5 h-3.5" /> Copy</button>
            </div>
            <SafeMarkdown className="p-4 text-foreground">{result}</SafeMarkdown>
            <div className="flex gap-2 p-3 border-t border-border">
              <button onClick={() => { saveNote({ title: `${topic} — ${level}`, content: result, source: "Languages Learning" }); void addToAnswerCollection("saved", { title: `${topic} — ${level}`, content: result, source: "Languages Learning", subject: "Language", questionType: level }).then(() => toast({ title: "সেভ হয়েছে", description: "Profile → AI Collection-এ রাখা হলো।" }), () => toast({ title: "Notes-এ সেভ হয়েছে", description: "Profile-এ রাখতে লগইন করো।" })); }}
                className="flex-1 bg-muted rounded-xl py-2 text-[11px] font-semibold">💾 Save</button>
              <button onClick={() => { downloadNote({ id: "tmp", title: topic, content: result, source: "Languages Learning", createdAt: Date.now() }); void addToAnswerCollection("downloaded", { title: topic, content: result, source: "Languages Learning", subject: "Language", questionType: level }).catch(() => undefined); }}
                className="flex-1 bg-muted rounded-xl py-2 text-[11px] font-semibold flex items-center justify-center gap-1"><Download className="w-3.5 h-3.5" /> Download</button>
              <button onClick={() => generate("আগেরটার চেয়ে ভিন্নভাবে ও আরও উদাহরণসহ লেখো")}
                className="flex-1 bg-muted rounded-xl py-2 text-[11px] font-semibold flex items-center justify-center gap-1"><RefreshCw className="w-3.5 h-3.5" /> Regenerate</button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default LanguageLearningPage;
