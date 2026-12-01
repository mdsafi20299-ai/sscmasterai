import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  History, Heart, Bookmark, Trash2, Download, Trophy, Target, Brain,
  KeyRound, HelpCircle, Shield, FileText, Phone, Bell, BarChart3, Loader2, Sparkles
} from "lucide-react";
import {
  getExamHistory, clearExamHistory, getSaved, removeSaved, getFavorites, removeFavorite,
  getGoal, setGoal, getNotif, setNotif, type ExamRecord
} from "@/lib/examHistory";
import { generateExamReportPDF } from "@/lib/pdfReport";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import SafeMarkdown from "@/components/SafeMarkdown";
import { parseChatCreditHeader, parseChatCreditStatus, type ChatCreditStatus } from "@/lib/chatCredits";
import { parseAssistantStream } from "@/lib/chatResponse";
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid
} from "recharts";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

export type ProfileDialogKind =
  | "history" | "favorites" | "saved" | "progress" | "goal" | "ai-rec"
  | "password" | "notif" | "contact" | "faq" | "privacy" | "terms" | null;

interface Props {
  kind: ProfileDialogKind;
  onClose: () => void;
}

const TITLES: Record<Exclude<ProfileDialogKind, null>, string> = {
  history: "📊 পরীক্ষার ইতিহাস",
  favorites: "❤️ ফেভারিট প্রশ্ন",
  saved: "🔖 সেভ করা প্রশ্ন",
  progress: "📈 প্রগ্রেস চার্ট",
  goal: "🎯 লক্ষ্য নির্ধারণ",
  "ai-rec": "🧠 AI সুপারিশ",
  password: "🔐 পাসওয়ার্ড পরিবর্তন",
  notif: "🔔 নোটিফিকেশন সেটিংস",
  contact: "📞 যোগাযোগ",
  faq: "❓ সাহায্য ও FAQ",
  privacy: "🛡️ প্রাইভেসি পলিসি",
  terms: "📄 শর্তাবলী",
};

const ProfileDialogs = ({ kind, onClose }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();

  return (
    <Dialog open={kind !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{kind ? TITLES[kind] : ""}</DialogTitle>
        </DialogHeader>
        {kind === "history" && <HistoryView />}
        {kind === "favorites" && <SavedListView type="fav" />}
        {kind === "saved" && <SavedListView type="saved" />}
        {kind === "progress" && <ProgressView />}
        {kind === "goal" && <GoalView toast={toast} />}
        {kind === "ai-rec" && <AIRecView />}
        {kind === "password" && <PasswordView toast={toast} email={user?.email || ""} />}
        {kind === "notif" && <NotifView />}
        {kind === "contact" && <ContactView />}
        {kind === "faq" && <FaqView />}
        {kind === "privacy" && <PrivacyView />}
        {kind === "terms" && <TermsView />}
      </DialogContent>
    </Dialog>
  );
};

export const HistoryView = () => {
  const [list, setList] = useState<ExamRecord[]>(getExamHistory());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const refresh = () => setList(getExamHistory());

  if (list.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-6">এখনো কোনো পরীক্ষা দাওনি 🎯</p>;
  }
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={() => { clearExamHistory(); refresh(); }}
          className="text-xs text-destructive flex items-center gap-1">
          <Trash2 className="w-3 h-3" /> সব মুছে ফেলো
        </button>
      </div>
      {list.map((r) => (
        <div key={r.id} className="bg-secondary rounded-xl p-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-bold text-foreground">{r.subject}</p>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              r.percent >= 70 ? "bg-emerald-500/20 text-emerald-700" :
              r.percent >= 50 ? "bg-amber-500/20 text-amber-700" : "bg-red-500/20 text-red-600"
            }`}>{r.percent}%</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {r.correct}/{r.total} সঠিক • {new Date(r.takenAt).toLocaleDateString("bn-BD")}
          </p>
          <button onClick={async () => {
            setDownloadingId(r.id);
            try { await generateExamReportPDF(r); } catch {}
            setDownloadingId(null);
          }}
            disabled={downloadingId === r.id}
            className="mt-2 w-full py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center gap-1.5">
            {downloadingId === r.id
              ? <><Loader2 className="w-3 h-3 animate-spin" /> তৈরি হচ্ছে...</>
              : <><Download className="w-3 h-3" /> PDF ডাউনলোড</>}
          </button>
        </div>
      ))}
    </div>
  );
};

export const SavedListView = ({ type }: { type: "saved" | "fav" }) => {
  const [list, setList] = useState(() => type === "fav" ? getFavorites() : getSaved());
  const remove = (id: string) => {
    type === "fav" ? removeFavorite(id) : removeSaved(id);
    setList(type === "fav" ? getFavorites() : getSaved());
  };
  if (list.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        কোনো {type === "fav" ? "ফেভারিট" : "সেভ করা"} প্রশ্ন নেই।<br />
        <span className="text-xs">AI চ্যাটে প্রশ্ন করার সময় সেভ/ফেভ বাটনে ক্লিক করো।</span>
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {list.map((q) => (
        <div key={q.id} className="bg-secondary rounded-xl p-3">
          <p className="text-sm font-medium text-foreground">{q.question}</p>
          {q.answer && <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{q.answer}</p>}
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-muted-foreground">{new Date(q.savedAt).toLocaleDateString("bn-BD")}</span>
            <button onClick={() => remove(q.id)} className="text-destructive">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export const ProgressView = () => {
  const records = getExamHistory().slice(0, 10).reverse();
  if (records.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-6">পরীক্ষা দিলে এখানে চার্ট দেখাবে 📊</p>;
  }
  const data = records.map((r, i) => ({
    name: `T${i + 1}`,
    score: r.percent,
    subject: r.subject.slice(0, 6),
  }));
  const avg = Math.round(records.reduce((a, r) => a + r.percent, 0) / records.length);
  const best = Math.max(...records.map(r => r.percent));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-primary/10 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-primary">{records.length}</p>
          <p className="text-[10px] text-muted-foreground">মোট পরীক্ষা</p>
        </div>
        <div className="bg-emerald-500/10 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-emerald-600">{avg}%</p>
          <p className="text-[10px] text-muted-foreground">গড় স্কোর</p>
        </div>
        <div className="bg-amber-500/10 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-amber-600">{best}%</p>
          <p className="text-[10px] text-muted-foreground">সেরা</p>
        </div>
      </div>
      <div className="bg-secondary rounded-xl p-3 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
            <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const GoalView = ({ toast }: { toast: any }) => {
  const [g, setG] = useState(getGoal());
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs">দৈনিক পড়ার সময় (মিনিট)</Label>
        <Input type="number" value={g.dailyMinutes} onChange={e => setG({ ...g, dailyMinutes: +e.target.value })} />
      </div>
      <div>
        <Label className="text-xs">টার্গেট GPA</Label>
        <Input type="number" step="0.01" value={g.targetGpa} onChange={e => setG({ ...g, targetGpa: +e.target.value })} />
      </div>
      <div>
        <Label className="text-xs">সাপ্তাহিক পরীক্ষা সংখ্যা</Label>
        <Input type="number" value={g.weeklyTests} onChange={e => setG({ ...g, weeklyTests: +e.target.value })} />
      </div>
      <Button onClick={() => { setGoal(g); toast({ title: "✅ লক্ষ্য সেভ হয়েছে" }); }} className="w-full">
        <Target className="w-4 h-4" /> সেভ করো
      </Button>
    </div>
  );
};

export const AIRecView = () => {
  const { session } = useAuth();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [creditStatus, setCreditStatus] = useState<ChatCreditStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  useEffect(() => {
    if (!session?.access_token) {
      setCreditStatus(null);
      setStatusLoading(false);
      return;
    }
    let active = true;
    void supabase.functions.invoke("chat", { body: { action: "credit-status" } })
      .then(({ data, error }) => {
        if (active) setCreditStatus(error ? null : parseChatCreditStatus(data));
      })
      .catch(() => { if (active) setCreditStatus(null); })
      .finally(() => { if (active) setStatusLoading(false); });
    return () => { active = false; };
  }, [session?.access_token]);

  const generate = async () => {
    if (!session?.access_token || !creditStatus) return;
    const records = getExamHistory().slice(0, 5);
    const summary = records.length === 0
      ? "ব্যবহারকারী এখনো কোনো পরীক্ষা দেয়নি।"
      : records.map(r => `${r.subject}: ${r.percent}% (${r.correct}/${r.total})`).join(", ");
    const goal = getGoal();
    const prompt = `নিচের SSC শিক্ষার্থীর সাম্প্রতিক পারফরম্যান্স:
${summary}
লক্ষ্য GPA: ${goal.targetGpa}, দৈনিক ${goal.dailyMinutes} মিনিট পড়া।

এই ডেটার ভিত্তিতে ৫টি ব্যক্তিগত পড়ার সুপারিশ দাও — কোন বিষয়ে বেশি ফোকাস দরকার, পরবর্তী পদক্ষেপ কী, এবং motivation।  
সংক্ষিপ্ত, বুলেট পয়েন্টে, বাংলায়।`;
    setText("");
    setLoading(true);
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ mode: "ask", messages: [{ role: "user", content: prompt }], message: prompt, requestId: crypto.randomUUID() }),
      });
      const updatedStatus = parseChatCreditHeader(resp.headers);
      if (updatedStatus) setCreditStatus(updatedStatus);
      if (resp.status === 402) {
        const body: unknown = await resp.json().catch(() => null);
        const parsedStatus = parseChatCreditStatus(body);
        if (parsedStatus) setCreditStatus(parsedStatus);
        setText("আজকের ১০টি AI message ব্যবহার হয়েছে। পরের দিন আবার চেষ্টা করো বা Premium দেখো।");
        return;
      }
      if (!resp.ok || !resp.body) throw new Error("request_failed");
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let acc = "", buf = "";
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
            const parsedEvent: unknown = JSON.parse(j);
            if (typeof parsedEvent !== "object" || parsedEvent === null || !("choices" in parsedEvent)) continue;
            const choices = (parsedEvent as { choices?: unknown }).choices;
            const first = Array.isArray(choices) ? choices[0] : null;
            if (typeof first !== "object" || first === null || !("delta" in first)) continue;
            const delta = (first as { delta?: unknown }).delta;
            if (typeof delta !== "object" || delta === null || !("content" in delta)) continue;
            const content = (delta as { content?: unknown }).content;
            if (typeof content === "string" && content) {
              acc += content;
              setText(parseAssistantStream(acc).content);
            }
          } catch {}
        }
      }
    } catch {
      setText("AI সুপারিশ তৈরি হয়নি। Credit খরচ নিশ্চিত না হলে আবার নিজে চেষ্টা করো।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {statusLoading && <p className="text-xs text-muted-foreground">AI credit status দেখা হচ্ছে…</p>}
      {!statusLoading && creditStatus && <p className="text-xs text-muted-foreground">{creditStatus.premium ? "Premium-এ অতিরিক্ত credit লাগবে না।" : `এই অনুরোধে ১০ credits ও ১টি দৈনিক message ব্যবহার হবে; আজ ${creditStatus.messages_remaining ?? 0}টি বাকি।`}</p>}
      {!statusLoading && !creditStatus && <p className="text-xs text-muted-foreground">AI সুপারিশের জন্য আগে লগইন করো।</p>}
      {text && <SafeMarkdown className="rounded-md bg-secondary p-3 text-sm leading-relaxed text-foreground">{text}</SafeMarkdown>}
      <Button type="button" onClick={() => void generate()} disabled={loading || statusLoading || !creditStatus || (!creditStatus.premium && (creditStatus.messages_remaining ?? 0) < 1)} className="w-full rounded-md">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {loading ? "AI বিশ্লেষণ করছে…" : creditStatus?.premium ? "AI সুপারিশ তৈরি করো" : "AI সুপারিশ · ১০ credits"}
      </Button>
    </div>
  );
};

export const PasswordView = ({ toast, email }: { toast: any; email: string }) => {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const update = async () => {
    if (pw.length < 6) return toast({ title: "অন্তত ৬ অক্ষর", variant: "destructive" });
    if (pw !== pw2) return toast({ title: "পাসওয়ার্ড মেলেনি", variant: "destructive" });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return toast({ title: "ত্রুটি", description: error.message, variant: "destructive" });
    toast({ title: "✅ পাসওয়ার্ড পরিবর্তিত হয়েছে" });
    setPw(""); setPw2("");
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{email || "Guest mode-এ পাসওয়ার্ড পরিবর্তন সম্ভব নয়"}</p>
      <Input type="password" placeholder="নতুন পাসওয়ার্ড" value={pw} onChange={e => setPw(e.target.value)} />
      <Input type="password" placeholder="পুনরায় লেখো" value={pw2} onChange={e => setPw2(e.target.value)} />
      <Button onClick={update} disabled={busy || !email} className="w-full">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} আপডেট করো
      </Button>
    </div>
  );
};

export const NotifView = () => {
  const [on, setOn] = useState(getNotif());
  const toggle = (v: boolean) => { setOn(v); setNotif(v); };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-secondary rounded-xl p-3">
        <div>
          <p className="text-sm font-medium">দৈনিক রিমাইন্ডার</p>
          <p className="text-xs text-muted-foreground">পড়ার সময় এর জন্য নোটিফিকেশন</p>
        </div>
        <Switch checked={on} onCheckedChange={toggle} />
      </div>
      <p className="text-xs text-muted-foreground">📌 মোবাইল অ্যাপে পুশ নোটিফিকেশন কাজ করবে।</p>
    </div>
  );
};

export const ContactView = ({ purpose = "support" }: { purpose?: string }) => (
  <div className="space-y-3 text-sm">
    {purpose !== "support" && <p className="text-xs text-muted-foreground">{purpose === "report" ? "Report a problem by email; this app does not submit reports to a ticket system." : "Send feedback using your email app; feedback is not stored in the app."}</p>}
    <a href={`mailto:support@sscmaster.ai?subject=${encodeURIComponent(purpose === "report" ? "Problem report" : purpose === "feedback" ? "App feedback" : "Support request")}`} className="block bg-secondary rounded-xl p-3 hover:bg-secondary/80 transition">✉️ Send {purpose === "report" ? "problem report" : purpose === "feedback" ? "feedback" : "support request"}</a>
    <div className="bg-secondary rounded-xl p-3">📧 support@sscmaster.ai</div>
    <a href="tel:01867143323" className="block bg-secondary rounded-xl p-3 hover:bg-secondary/80 transition">
      📞 <span className="font-semibold">01867143323</span>
    </a>
    <a href="https://wa.me/8801867143323" target="_blank" rel="noreferrer" className="block bg-secondary rounded-xl p-3 hover:bg-secondary/80 transition">
      💬 WhatsApp: 01867143323
    </a>
    <div className="bg-secondary rounded-xl p-3">🌐 facebook.com/sscmaster</div>
    <p className="text-xs text-muted-foreground">দ্রুত সাহায্য পেতে অ্যাপের Admin Chat ব্যবহার করো।</p>
  </div>
);

export const FaqView = ({ topic = "help" }: { topic?: string } = {}) => {
  const faqs = [
    { q: "Free Trial কতদিনের?", a: "একদিনের Free Trial। তারপর Premium সুবিধা পেতে সাবস্ক্রিপশন দরকার।" },
    { q: "AI প্রশ্ন সলভ কীভাবে?", a: "Ask AI পেজে গিয়ে প্রশ্ন লেখো বা ছবি দাও।" },
    { q: "PDF কীভাবে ডাউনলোড করি?", a: "পরীক্ষা দিয়ে রেজাল্ট পেজে PDF বাটন আছে।" },
    { q: "প্রিমিয়াম দাম?", a: "মাসিক ৳১২২ অথবা বার্ষিক ৳১১৯৯।" },
  ];
  const visibleFaqs = topic === "how-to"
    ? faqs.filter((faq) => faq.q.includes("কীভাবে") || faq.q.includes("কীভাবে"))
    : topic === "ai-guide"
      ? faqs.filter((faq) => faq.q.includes("AI প্রশ্ন"))
      : topic === "troubleshooting"
        ? []
        : faqs;
  return (
    <div className="space-y-2">
      {topic === "troubleshooting" && <p className="text-xs text-muted-foreground">No troubleshooting guides are published yet. Use Contact Support to reach the listed support channels.</p>}
      {visibleFaqs.map((f, i) => (
        <details key={i} className="bg-secondary rounded-xl p-3">
          <summary className="text-sm font-semibold cursor-pointer">{f.q}</summary>
          <p className="text-xs text-muted-foreground mt-2">{f.a}</p>
        </details>
      ))}
    </div>
  );
};

export const PrivacyView = () => (
  <div className="text-xs text-foreground space-y-2 leading-relaxed">
    <p>🔒 SSC Master AI আপনার ব্যক্তিগত তথ্য সুরক্ষিত রাখে।</p>
    <p>আমরা সংগ্রহ করি: ইমেইল, পরীক্ষার ইতিহাস, পছন্দসমূহ। এগুলো শুধুমাত্র অ্যাপের কার্যকারিতার জন্য ব্যবহৃত হয়।</p>
    <p>কোনো ডেটা তৃতীয় পক্ষের কাছে বিক্রি করা হয় না।</p>
    <p>সব AI চ্যাট স্থানীয়ভাবে সংরক্ষিত হয়।</p>
  </div>
);

export const TermsView = () => (
  <div className="text-xs text-foreground space-y-2 leading-relaxed">
    <p>📌 এই অ্যাপ ব্যবহার করে আপনি সম্মত হচ্ছেন:</p>
    <p>১. শুধুমাত্র শিক্ষাগত উদ্দেশ্যে ব্যবহার।</p>
    <p>২. AI-উৎপাদিত উত্তর সর্বদা সঠিক নাও হতে পারে — যাচাই করুন।</p>
    <p>৩. অ্যাকাউন্ট শেয়ার করা যাবে না।</p>
    <p>৪. প্রিমিয়াম সাবস্ক্রিপশন রিফান্ডযোগ্য নয়।</p>
  </div>
);

export default ProfileDialogs;
