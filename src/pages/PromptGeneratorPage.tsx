import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, RefreshCw, Send, ThumbsDown, ThumbsUp, Share2 } from "lucide-react";
import SafeMarkdown from "@/components/SafeMarkdown";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

export const classifyPromptGeneratorFailure = (status: number) => {
  if (status === 401) return "login_required";
  if (status === 402) return "insufficient_credits";
  if (status === 429) return "rate_limited";
  return "unavailable";
};

const automaticPromptRequests = new Map<string, Promise<string>>();

export const getOrStartAutomaticPrompt = (key: string, request: () => Promise<string>) => {
  const existing = automaticPromptRequests.get(key);
  if (existing) return existing;

  const pending = request();
  automaticPromptRequests.set(key, pending);
  const clear = () => setTimeout(() => {
    if (automaticPromptRequests.get(key) === pending) automaticPromptRequests.delete(key);
  }, 5000);
  void pending.then(clear, clear);
  return pending;
};

/** Home options open here: a ready answer/prompt is generated in place, never sent to the Ask page. */
const PromptGeneratorPage = () => {
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const [params] = useSearchParams();
  const topic = params.get("topic") || "SSC";
  const mode = params.get("mode") || "ask";
  const isSearch = params.get("search") === "1";
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [desc, setDesc] = useState("");
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const started = useRef(false);

  const run = async (extra = "", deduplicateInitial = false) => {
    setLoading(true);
    setResult("");
    setError("");
    const ask = isSearch
      ? `"${topic}" — এই বিষয়ে Google সার্চের মতো সব গুরুত্বপূর্ণ তথ্য সংক্ষেপে গুছিয়ে বলো।`
      : `"${topic}" অপশনের জন্য একটি সম্পূর্ণ, ব্যবহার উপযোগী কনটেন্ট/প্রম্পট তৈরি করো।`;
    const content = extra ? `${ask}\n\nআগের ফলাফল:\n${result}\n\nএভাবে উন্নত করো: ${extra}` : ask;
    try {
      if (!user || !session?.access_token) throw new Error("login_required");
      const request = async () => {
        const res = await fetch(FN, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ mode, messages: [{ role: "user", content }], message: content, requestId: crypto.randomUUID() }),
        });
        if (!res.ok) throw new Error(classifyPromptGeneratorFailure(res.status));
        if (!res.body) throw new Error("unavailable");
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "", full = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf("\n")) !== -1) {
            const line = buf.slice(0, i).trim();
            buf = buf.slice(i + 1);
            if (!line.startsWith("data:")) continue;
            const d = line.slice(5).trim();
            if (d === "[DONE]") continue;
            try { const t = JSON.parse(d)?.choices?.[0]?.delta?.content; if (t) { full += t; setResult(full); } } catch {}
          }
        }
        return full;
      };
      const autoKey = deduplicateInitial && user
        ? JSON.stringify([user.id, mode, topic, isSearch])
        : null;
      const full = autoKey ? await getOrStartAutomaticPrompt(autoKey, request) : await request();
      if (!full.trim()) throw new Error("unavailable");
      setResult(full);
    } catch (e) {
      const failure = e instanceof Error ? e.message : "unavailable";
      setError(
        failure === "login_required" ? "এই AI উত্তর তৈরি করতে আগে Login করো।"
          : failure === "insufficient_credits" ? "AI ক্রেডিট শেষ। পরে চেষ্টা করো।"
            : failure === "rate_limited" ? "AI পরিষেবার অনুরোধের সীমা পূর্ণ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করো।"
              : "ফলাফল তৈরি করা যায়নি। আবার চেষ্টা করো।",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (!started.current) { started.current = true; void run("", true); } }, []);

  const download = () => {
    const url = URL.createObjectURL(new Blob([result], { type: "text/plain" }));
    const a = document.createElement("a"); a.href = url; a.download = `${topic}.txt`; a.click();
  };

  return (
    <AppLayout>
      <div className="header-dark px-4 pt-5 pb-5 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 flex items-center justify-center">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-sm font-black text-primary-foreground truncate">{isSearch ? `🔍 ${topic}` : topic}</h1>
      </div>
      <div className="px-4 py-4 space-y-3">
        <div className="bg-card rounded-2xl p-4 border border-border min-h-[160px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <p className="text-xs text-muted-foreground">তৈরি হচ্ছে...</p>
            </div>
          ) : error ? (
            <p role="alert" className="text-sm text-destructive">{error}</p>
          ) : (
            <SafeMarkdown className="prose prose-sm max-w-none dark:prose-invert text-foreground">{result}</SafeMarkdown>
          )}
        </div>
        {!loading && result && (
          <div className="grid grid-cols-6 gap-1.5">
            {[
              { i: Copy, f: () => { navigator.clipboard.writeText(result); toast.success("কপি হয়েছে"); } },
              { i: ThumbsUp, f: () => setVote("up"), on: vote === "up" },
              { i: ThumbsDown, f: () => setVote("down"), on: vote === "down" },
              { i: Download, f: download },
              { i: Share2, f: () => navigator.share?.({ text: result }).catch(() => {}) },
              { i: RefreshCw, f: () => run() },
            ].map((b, k) => (
              <button key={k} onClick={b.f} className={`h-10 rounded-xl border border-border flex items-center justify-center ${b.on ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>
                <b.i className="w-4 h-4" />
              </button>
            ))}
          </div>
        )}
        <div className="rgb-glow bg-card rounded-2xl border border-border flex items-end gap-2 p-2">
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} maxLength={10000}
            placeholder="বর্ণনা লিখে ফলাফল আপগ্রেড করো..."
            className="flex-1 bg-transparent resize-none outline-none text-sm p-1 text-foreground placeholder:text-muted-foreground" />
          <button disabled={!desc.trim() || loading} onClick={() => { run(desc.trim()); setDesc(""); }}
            className="w-10 h-10 rounded-xl gradient-primary text-primary-foreground flex items-center justify-center disabled:opacity-40">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </AppLayout>
  );
};

export default PromptGeneratorPage;
