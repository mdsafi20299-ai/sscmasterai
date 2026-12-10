import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, Loader2, UploadCloud, Check } from "lucide-react";
import SafeMarkdown from "@/components/SafeMarkdown";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { extractDraft, publishContent } from "@/lib/adminContent";
import { readAdminAiHistory, writeAdminAiHistory, type AdminAiMessage } from "@/lib/adminAiHistory";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-ai-chat`;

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
    if (!window.confirm(`“${draft.title}” SSC Master AI-তে প্রকাশ করবে?`)) return;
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
    <div className="mt-2 border-t border-border pt-2">
      <p className="mb-2 text-[10px] text-muted-foreground">Preview: <span className="font-semibold text-foreground">{draft.title}</span> · {draft.kind}</p>
      <Button type="button" onClick={publish} disabled={busy || done}
        className="w-full rounded-md text-[11px] font-bold">
        {done ? <Check className="w-3.5 h-3.5" /> : busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
        {done ? "Main App-এ প্রকাশিত" : `Main App-এ Publish করো (${draft.kind})`}
      </Button>
    </div>
  );
};

const AdminAiChatPage = () => {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [params] = useSearchParams();
  const [messages, setMessages] = useState<AdminAiMessage[]>([]);
  const [historyOwnerId, setHistoryOwnerId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef(false);
  const historyReady = Boolean(userId && historyOwnerId === userId);
  const visibleMessages = historyReady ? messages : [];

  useEffect(() => {
    setMessages(userId ? readAdminAiHistory(userId) : []);
    setHistoryOwnerId(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId || !historyReady) return;
    writeAdminAiHistory(userId, messages);
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, historyReady, userId]);

  const send = async (text: string) => {
    if (!text.trim() || loading || !userId || !historyReady) return;
    const next: AdminAiMessage[] = [...messages, { role: "user", content: text.trim(), ts: Date.now() }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          messages: next.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (resp.status === 402) throw new Error("workspace_credits_exhausted");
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
    } catch (error) {
      const content = error instanceof Error && error.message === "workspace_credits_exhausted"
        ? "AI পরিষেবার ক্রেডিট শেষ হওয়ায় উত্তর তৈরি হয়নি। Workspace-এ AI ক্রেডিট যোগ করলে আবার কাজ করবে।"
        : "দুঃখিত, এই মুহূর্তে রেসপন্স দিতে পারছি না। একটু পরে চেষ্টা করো 🙏";
      setMessages((prev) => [...prev, { role: "assistant", content, ts: Date.now() }]);
    }
    setLoading(false);
  };

  useEffect(() => {
    const q = params.get("q");
    if (q && historyReady && !sentRef.current) {
      sentRef.current = true;
      send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, historyReady]);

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
        {visibleMessages.length === 0 && (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-3">
              <Bot className="w-8 h-8 text-primary-foreground" />
            </div>
            <h3 className="text-sm font-bold text-foreground mb-1">কী করতে চাও, Admin?</h3>
            <div className="flex flex-wrap gap-2 justify-center px-4 mt-3">
              {QUICK.map((q) => (
                <Button key={q} type="button" variant="outline" disabled={!historyReady || loading} onClick={() => send(q)}
                  className="h-auto rounded-full bg-secondary px-3 py-1.5 text-[11px] font-medium text-secondary-foreground">{q}</Button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {visibleMessages.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user" ? "gradient-primary text-primary-foreground rounded-br-md" : "bg-card shadow-card text-foreground rounded-bl-md"}`}>
                {m.role === "assistant" ? (
                  <>
                    <SafeMarkdown className="prose prose-sm max-w-none">{m.content}</SafeMarkdown>
                    <PublishBar content={m.content} />
                  </>
                ) : m.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && visibleMessages[visibleMessages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-card shadow-card rounded-2xl px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-background/90 backdrop-blur-lg border-t border-border px-3 py-2.5">
        <div className="max-w-md mx-auto flex gap-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} disabled={!historyReady || loading}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={historyReady ? "Admin command লেখো..." : "Admin ইতিহাস লোড হচ্ছে…"}
            className="flex-1 px-3 py-2 rounded-xl border border-border bg-card text-sm resize-none outline-none focus:ring-2 focus:ring-primary/30 max-h-24" />
          <Button type="button" variant="default" size="icon" aria-label="Send Admin AI message" onClick={() => send(input)} disabled={!input.trim() || loading || !historyReady}
            className="h-10 w-10 shrink-0 rounded-xl">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminAiChatPage;
