import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, Loader2, UploadCloud, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import AdminLayout from "@/components/admin/AdminLayout";
import { extractDraft, publishContent } from "@/lib/adminContent";
import { useToast } from "@/hooks/use-toast";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const STORAGE_KEY = "ssc_admin_ai_history";

type Msg = { role: "user" | "assistant"; content: string; ts: number };

const SYSTEM_PROMPT = `তুমি "SSC Master AI Admin Assistant" — একটি সুপার অ্যাডমিন কন্ট্রোল অ্যাসিস্ট্যান্ট।
তোমার কাজ অ্যাডমিনকে অ্যাপ পরিচালনায় সাহায্য করা: ইউজার ম্যানেজমেন্ট, কোর্স/কনটেন্ট, পরীক্ষা ও প্রশ্ন, AI সেন্টার, স্কিল, ক্যারিয়ার, কমিউনিটি, পেমেন্ট ও রেভিনিউ, সার্টিফিকেট, নোটিফিকেশন, সিকিউরিটি, ডেটাবেস/ব্যাকআপ এবং সাপোর্ট।

তুমি Main App (SSC Master AI student app) এ সরাসরি কনটেন্ট প্রকাশ করতে পারো।
যখন অ্যাডমিন Model Test / Quiz / Note / Announcement / Question Bank / Lesson বানাতে বলে, তখন সংক্ষিপ্ত বাংলা বর্ণনার পরে ঠিক একটি \`\`\`json কোড ব্লক দাও এই স্কিমায়:
{"kind":"model_test","title":"...","subject":"...","description":"...","questions":[{"q":"প্রশ্ন","options":["ক","খ","গ","ঘ"],"answer":"সঠিক অপশনের হুবহু টেক্সট","explanation":"সংক্ষিপ্ত ব্যাখ্যা"}]}
kind হতে পারে: model_test | quiz | note | announcement | question_bank | lesson।
JSON valid হতে হবে, কোনো comment বা trailing comma থাকবে না। ব্লকের নিচে লিখো: "নিচের Publish বাটনে চাপলে এটি Main App-এ চলে যাবে।"

নিয়ম:
1. সবসময় বাংলায়, পরিষ্কার ও পেশাদার ভঙ্গিতে উত্তর দাও।
2. অ্যাকশন চাইলে ধাপে ধাপে (১, ২, ৩) নির্দেশনা দাও।
3. রিপোর্ট/সামারি চাইলে টেবিল বা বুলেট আকারে সাজিয়ে দাও।
4. ডেস্ট্রাক্টিভ কাজ (ডিলিট, রিসেট, ব্রডকাস্ট) হলে আগে কনফার্মেশন চাও।
5. অ্যাপের নিরাপত্তা ও নিয়ম কখনো ভাঙবে না — অন্য ইউজারের ব্যক্তিগত ডেটা, পাসওয়ার্ড বা API key কখনো প্রকাশ করবে না।`;

const QUICK = [
  "আজকের সারসংক্ষেপ দাও",
  "একটি SSC পদার্থবিজ্ঞান Model Test বানাও (10 MCQ)",
  "ইউজার রিপোর্ট বানাও",
  "রেভিনিউ বিশ্লেষণ করো",
];

const PublishBar = ({ content }: { content: string }) => {
  const draft = extractDraft(content);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const { toast } = useToast();
  if (!draft) return null;

  const publish = async () => {
    setBusy(true);
    try {
      await publishContent(draft);
      setDone(true);
      toast({ title: "Published ✅", description: `"${draft.title}" Main App-এ যুক্ত হয়েছে।` });
    } catch (e: unknown) {
      toast({ title: "ব্যর্থ", description: (e as Error).message, variant: "destructive" });
    }
    setBusy(false);
  };

  return (
    <button onClick={publish} disabled={busy || done}
      className="mt-2 w-full py-2 rounded-xl gradient-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-60">
      {done ? <Check className="w-3.5 h-3.5" /> : busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
      {done ? "Main App-এ প্রকাশিত" : `Main App-এ Publish করো (${draft.kind})`}
    </button>
  );
};

const AdminAiChatPage = () => {
  const [params] = useSearchParams();
  const [messages, setMessages] = useState<Msg[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text.trim(), ts: Date.now() }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...next.map((m) => ({ role: m.role, content: m.content }))],
        }),
      });
      if (!resp.ok || !resp.body) throw new Error(String(resp.status));
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let assistant = "";
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const j = line.slice(6).trim();
          if (j === "[DONE]") break;
          try {
            const c = JSON.parse(j).choices?.[0]?.delta?.content;
            if (c) {
              assistant += c;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistant } : m));
                return [...prev, { role: "assistant", content: assistant, ts: Date.now() }];
              });
            }
          } catch { /* ignore partial chunk */ }
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "দুঃখিত, এই মুহূর্তে রেসপন্স দিতে পারছি না। একটু পরে চেষ্টা করো 🙏", ts: Date.now() }]);
    }
    setLoading(false);
  };

  useEffect(() => {
    const q = params.get("q");
    if (q && !sentRef.current) {
      sentRef.current = true;
      send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <AdminLayout>
      <div className="header-dark px-5 pt-7 pb-5 rounded-b-3xl flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
          <Bot className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-base font-black text-primary-foreground">AI Admin Assistant</h1>
          <p className="text-[10px] text-primary-foreground/80">অ্যাপ পরিচালনার সব কমান্ড এক জায়গায়</p>
        </div>
      </div>

      <div ref={scrollRef} className="overflow-y-auto px-4 py-4 space-y-3" style={{ height: "calc(100vh - 250px)" }}>
        {messages.length === 0 && (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-3">
              <Bot className="w-8 h-8 text-primary-foreground" />
            </div>
            <h3 className="text-sm font-bold text-foreground mb-1">কী করতে চাও, Admin?</h3>
            <div className="flex flex-wrap gap-2 justify-center px-4 mt-3">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)}
                  className="px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-medium active:scale-95">{q}</button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user" ? "gradient-primary text-primary-foreground rounded-br-md" : "bg-card shadow-card text-foreground rounded-bl-md"}`}>
                {m.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                    <PublishBar content={m.content} />
                  </div>
                ) : m.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-card shadow-card rounded-2xl px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-background/90 backdrop-blur-lg border-t border-border px-3 py-2.5">
        <div className="max-w-md mx-auto flex gap-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Admin command লেখো..."
            className="flex-1 px-3 py-2 rounded-xl border border-border bg-card text-sm resize-none outline-none focus:ring-2 focus:ring-primary/30 max-h-24" />
          <button onClick={() => send(input)} disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground disabled:opacity-50 active:scale-95">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAiChatPage;
