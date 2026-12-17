import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ArrowLeft, Headphones, Loader2, CheckCircle2 } from "lucide-react";
import SafeMarkdown from "@/components/SafeMarkdown";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { pickedModelField } from "@/data/aiModels";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const STORAGE_KEY = "ssc_admin_chat_history";

type Msg = { role: "user" | "assistant"; content: string; ts: number };

const AdminChatPage = () => {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Msg[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    if (!session?.access_token) {
      setMessages((previous) => [...previous, { role: "assistant", content: "এই Support chat ব্যবহার করতে আগে Login করো।", ts: Date.now() }]);
      return;
    }
    const userMsg: Msg = { role: "user", content: text.trim(), ts: Date.now() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          mode: "support",
          ...pickedModelField(),
          requestId: crypto.randomUUID(),
          message: userMsg.content,
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (!resp.ok || !resp.body) throw new Error();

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
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistant } : m);
                }
                return [...prev, { role: "assistant", content: assistant, ts: Date.now() }];
              });
            }
          } catch {}
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "দুঃখিত, এই মুহূর্তে রেসপন্স দিতে পারছি না। একটু পরে আবার চেষ্টা করো 🙏", ts: Date.now() }]);
    }
    setLoading(false);
  };

  const quickReplies = [
    "অ্যাপে একটা সমস্যা পেয়েছি",
    "নতুন ফিচার সাজেস্ট করতে চাই",
    "আরও MCQ যোগ করো",
    "প্রিমিয়াম সংক্রান্ত প্রশ্ন",
  ];

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-5 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="text-primary-foreground mb-3">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
            <Headphones className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-primary-foreground flex items-center gap-1.5">
              Admin Support <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            </h1>
            <p className="text-[10px] text-primary-foreground/80">২৪/৭ AI-চালিত সহায়তা — তাৎক্ষণিক উত্তর</p>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="overflow-y-auto px-4 py-4 space-y-3" style={{ height: "calc(100vh - 250px)" }}>
        {messages.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-3">
              <Headphones className="w-8 h-8 text-primary-foreground" />
            </div>
            <h3 className="text-sm font-bold text-foreground mb-1">কেমন সাহায্য দরকার?</h3>
            <p className="text-xs text-muted-foreground mb-4 px-6">
              সমস্যা, ফিচার রিকোয়েস্ট, বা যেকোনো প্রশ্ন — সরাসরি লেখো 👇
            </p>
            <div className="flex flex-wrap gap-2 justify-center px-4">
              {quickReplies.map(q => (
                <button key={q} onClick={() => send(q)}
                  className="px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-medium active:scale-95">
                  {q}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "gradient-primary text-primary-foreground rounded-br-md"
                  : "bg-card shadow-card text-foreground rounded-bl-md"
              }`}>
                {m.role === "assistant" ? (
                  <SafeMarkdown className="prose prose-sm max-w-none">{m.content}</SafeMarkdown>
                ) : m.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-card shadow-card rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-background/90 backdrop-blur-lg border-t border-border px-3 py-2.5">
        <div className="max-w-md mx-auto flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="তোমার মেসেজ লেখো..."
            rows={1}
            className="flex-1 px-3 py-2 rounded-xl border border-border bg-card text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 max-h-24"
          />
          <button onClick={() => send(input)} disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground disabled:opacity-50 active:scale-95">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </AppLayout>
  );
};

export default AdminChatPage;
