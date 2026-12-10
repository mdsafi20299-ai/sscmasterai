import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Copy, Download, Heart, RefreshCw, Sparkles } from "lucide-react";
import SafeMarkdown from "@/components/SafeMarkdown";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { saveNote, downloadNote } from "@/lib/notes";
import { addToAnswerCollection } from "@/lib/answerCollection";
import { getActiveModel } from "@/data/aiModels";

const KINDS = [
  { id: "potro", label: "পত্র", desc: "ব্যক্তিগত / আনুষ্ঠানিক চিঠি", emoji: "✉️" },
  { id: "dorkhasto", label: "দরখাস্ত", desc: "প্রধান শিক্ষক / অফিস বরাবর আবেদন", emoji: "📄" },
];

const ApplicationWriterPage = () => {
  const navigate = useNavigate();
  const [kind, setKind] = useState<string | null>(null);
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [regenOpen, setRegenOpen] = useState(false);
  const [regenText, setRegenText] = useState("");

  const generate = async (extra?: string) => {
    if (!desc.trim()) return toast({ title: "আগে তোমার সমস্যা লেখো" });
    setLoading(true);
    setResult("");
    const started = Date.now();
    const kindLabel = KINDS.find((k) => k.id === kind)?.label ?? "দরখাস্ত";
    const prompt =
      `নিচের সমস্যা অনুযায়ী একটি পূর্ণাঙ্গ বাংলা ${kindLabel} লেখো। ` +
      `সঠিক ফরম্যাট (তারিখ, বরাবর, বিষয়, সম্বোধন, মূল বক্তব্য, বিনীত নিবেদক) ব্যবহার করো।\n\n` +
      `সমস্যা: ${desc}` +
      (extra ? `\n\nঅতিরিক্ত নির্দেশনা: ${extra}` : "");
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
      // minimum 5 second loading state
      const wait = Math.max(0, 5000 - (Date.now() - started));
      setTimeout(() => {
        setResult(text || "দুঃখিত, এখন লেখা তৈরি করা গেল না। আবার চেষ্টা করো।");
        setLoading(false);
      }, wait);
    } catch {
      setLoading(false);
      toast({ title: "সমস্যা হয়েছে", description: "আবার চেষ্টা করো" });
    }
  };

  return (
    <AppLayout>
      <div className="header-dark px-5 pt-7 pb-6 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => (result ? setResult("") : kind ? setKind(null) : navigate(-1))}
          className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div>
          <h1 className="text-base font-black text-primary-foreground">দরখাস্ত লিখ</h1>
          <p className="text-[10px] text-primary-foreground/65">পত্র ও দরখাস্ত — AI দিয়ে</p>
        </div>
      </div>

      <div className="px-5 -mt-3 space-y-3">
        {!kind && KINDS.map((k, i) => (
          <motion.button key={k.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }} onClick={() => setKind(k.id)}
            className="w-full rainbow-border rounded-2xl p-4 flex items-center gap-3 text-left">
            <span className="text-2xl">{k.emoji}</span>
            <span className="flex-1">
              <span className="block text-sm font-bold text-foreground">{k.label}</span>
              <span className="block text-[11px] text-muted-foreground">{k.desc}</span>
            </span>
            <span className="w-5 h-5 rounded-full border-2 border-primary" />
          </motion.button>
        ))}

        {kind && !result && (
          <div className="space-y-3">
            <div className="bg-card rounded-2xl p-4 border border-border shadow-card">
              <h2 className="text-base font-extrabold text-foreground mb-2">তোমার সমস্যা বলো</h2>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={7}
                maxLength={12000}
                placeholder="যেমন: তিন দিনের ছুটি দরকার, কারণ পারিবারিক অনুষ্ঠান..."
                className="w-full bg-muted/50 rounded-xl p-3 text-sm text-foreground outline-none resize-none" />
            </div>
            <button onClick={() => generate()} disabled={loading}
              className="w-full gradient-primary text-primary-foreground rounded-2xl py-3 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              {loading ? <><RefreshCw className="w-4 h-4 animate-spin" /> AI লিখছে...</> : <><Sparkles className="w-4 h-4" /> Generate</>}
            </button>
            {loading && (
              <p className="text-center text-[11px] text-muted-foreground animate-pulse">
                ✨ তোমার {KINDS.find((k) => k.id === kind)?.label} তৈরি হচ্ছে, একটু অপেক্ষা করো...
              </p>
            )}
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                <span className="text-[11px] font-bold text-muted-foreground">AI Result</span>
                <button onClick={() => { navigator.clipboard.writeText(result); toast({ title: "কপি হয়েছে" }); }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-primary">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
              <SafeMarkdown className="p-4 text-foreground">{result}</SafeMarkdown>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { saveNote({ title: "দরখাস্ত/পত্র", content: result, source: "দরখাস্ত লিখ" }); void Promise.all([addToAnswerCollection("liked", { title: "দরখাস্ত/পত্র", content: result, source: "দরখাস্ত লিখ", subject: "বাংলা/English লেখা", questionType: "দরখাস্ত/পত্র" }), addToAnswerCollection("saved", { title: "দরখাস্ত/পত্র", content: result, source: "দরখাস্ত লিখ", subject: "বাংলা/English লেখা", questionType: "দরখাস্ত/পত্র" })]).then(() => toast({ title: "সেভ হয়েছে", description: "Profile → AI Collection-এ রাখা হলো।" }), () => toast({ title: "Notes-এ সেভ হয়েছে", description: "Profile-এ রাখতে লগইন করো।" })); }}
                className="flex-1 bg-card border border-border rounded-xl py-2 text-[11px] font-semibold flex items-center justify-center gap-1"><Heart className="w-3.5 h-3.5 text-pink-500" /> Like/Save</button>
              <button onClick={() => { downloadNote({ id: "tmp", title: "দরখাস্ত", content: result, source: "দরখাস্ত লিখ", createdAt: Date.now() }); void addToAnswerCollection("downloaded", { title: "দরখাস্ত", content: result, source: "দরখাস্ত লিখ", subject: "বাংলা/English লেখা", questionType: "দরখাস্ত/পত্র" }).catch(() => undefined); }}
                className="flex-1 bg-card border border-border rounded-xl py-2 text-[11px] font-semibold flex items-center justify-center gap-1"><Download className="w-3.5 h-3.5 text-primary" /> Download</button>
              <button onClick={() => setRegenOpen((v) => !v)}
                className="flex-1 bg-card border border-border rounded-xl py-2 text-[11px] font-semibold flex items-center justify-center gap-1"><RefreshCw className="w-3.5 h-3.5 text-primary" /> Regenerate</button>
            </div>
            {regenOpen && (
              <div className="bg-card rounded-2xl p-3 border border-border space-y-2">
                <textarea value={regenText} onChange={(e) => setRegenText(e.target.value)} rows={3}
                  placeholder="কী পরিবর্তন চাও? যেমন: আরও সহজ করে লেখো"
                  className="w-full bg-muted/50 rounded-xl p-2.5 text-sm outline-none resize-none text-foreground" />
                <button onClick={() => { setRegenOpen(false); generate(regenText); }}
                  className="w-full gradient-primary text-primary-foreground rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1">
                  <Check className="w-3.5 h-3.5" /> নতুন করে লেখো
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ApplicationWriterPage;
