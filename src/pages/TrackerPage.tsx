import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Brain, BookCheck, RefreshCcw, Trash2, Check, Plus } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import {
  getMistakes, removeMistake, markMistakeRevised, addMistake,
  getChapters, upsertChapter, chapterPercent,
  getRevisions, addRevision, advanceRevision, removeRevision, dueRevisions,
  type Mistake, type ChapterProgress, type RevisionItem,
} from "@/lib/tracker";

type Tab = "mistake" | "chapter" | "revision";

const SUBJECTS = ["গণিত", "পদার্থ", "রসায়ন", "জীববিজ্ঞান", "বাংলা", "ইংরেজি", "ইতিহাস", "অর্থনীতি", "ICT", "ধর্ম"];
const KEYS: { k: keyof ChapterProgress; label: string }[] = [
  { k: "basic", label: "Basic" },
  { k: "mcq", label: "MCQ" },
  { k: "cq", label: "CQ" },
  { k: "sq", label: "SQ" },
  { k: "revision", label: "Revision" },
  { k: "mockTest", label: "Mock" },
];

const TrackerPage = () => {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>(() => searchParams.get("tab") === "revision" ? "revision" : "mistake");
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [chapters, setChapters] = useState<ChapterProgress[]>([]);
  const [revs, setRevs] = useState<RevisionItem[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({ question: "", subject: SUBJECTS[0], chapter: "" });
  const [chapForm, setChapForm] = useState({ subject: SUBJECTS[0], chapter: "" });
  const [revTopic, setRevTopic] = useState("");

  const refresh = () => {
    setMistakes(getMistakes());
    setChapters(getChapters());
    setRevs(getRevisions());
  };
  useEffect(refresh, []);

  const due = dueRevisions().length;

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-8 rounded-b-3xl">
        <button onClick={() => nav(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">🧠 Smart Study Tracker</h1>
        <p className="text-[11px] text-primary-foreground/80">ভুল, অধ্যায় ও রিভিশন একসাথে</p>
      </div>

      <div className="px-4 -mt-4 pb-6 space-y-4">
        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-card rounded-2xl p-1.5 shadow-elevated">
          {([
            { id: "mistake", icon: Brain, label: "ভুল" },
            { id: "chapter", icon: BookCheck, label: "অধ্যায়" },
            { id: "revision", icon: RefreshCcw, label: `রিভিশন${due ? ` (${due})` : ""}` },
          ] as { id: Tab; icon: any; label: string }[]).map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 ${
                tab === t.id ? "gradient-primary text-primary-foreground shadow-card" : "text-foreground"
              }`}>
              <t.icon className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>

        {/* MISTAKE NOTEBOOK */}
        {tab === "mistake" && (
          <div className="space-y-3">
            <button onClick={() => setShowAdd((v) => !v)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-dashed border-primary/40 text-xs font-bold text-primary">
              <Plus className="w-4 h-4" /> নতুন ভুল যোগ করো
            </button>
            {showAdd && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-2xl p-3 shadow-card space-y-2 border border-border">
                <input value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                  placeholder="যে প্রশ্নে ভুল করেছ"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm" />
                <div className="flex gap-2">
                  <select value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    className="flex-1 px-2 py-2 rounded-xl border border-border bg-background text-xs">
                    {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <input value={draft.chapter} onChange={(e) => setDraft({ ...draft, chapter: e.target.value })}
                    placeholder="অধ্যায়" className="flex-1 px-2 py-2 rounded-xl border border-border bg-background text-xs" />
                </div>
                <button onClick={() => {
                  if (!draft.question.trim()) return;
                  addMistake({ question: draft.question, subject: draft.subject, chapter: draft.chapter });
                  setDraft({ question: "", subject: SUBJECTS[0], chapter: "" });
                  setShowAdd(false); refresh();
                  toast({ title: "✅ ভুল যোগ হয়েছে" });
                }}
                  className="w-full py-2 rounded-xl gradient-primary text-primary-foreground text-xs font-bold">সংরক্ষণ</button>
              </motion.div>
            )}
            {mistakes.length === 0 ? (
              <Empty text="এখনো কোনো ভুল নেই 🎉" />
            ) : mistakes.map((m) => (
              <div key={m.id} className="bg-card rounded-2xl p-3 shadow-card border border-border">
                <p className="text-sm font-medium text-foreground">{m.question}</p>
                <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
                  {m.subject && <span className="px-2 py-0.5 rounded-full bg-muted">{m.subject}</span>}
                  {m.chapter && <span className="px-2 py-0.5 rounded-full bg-muted">{m.chapter}</span>}
                  <span>{new Date(m.createdAt).toLocaleDateString("bn-BD")}</span>
                  {m.revisedAt && <span className="text-emerald-500">✓ রিভাইজড</span>}
                </div>
                <div className="flex gap-2 mt-2">
                  <button onClick={() => nav(`/chat?q=${encodeURIComponent("এই প্রশ্নটি বুঝিয়ে দাও: " + m.question)}`)}
                    className="flex-1 py-1.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">AI কে বুঝিয়ে নাও</button>
                  <button onClick={() => { markMistakeRevised(m.id); refresh(); }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">
                    <Check className="w-3 h-3" />
                  </button>
                  <button onClick={() => { removeMistake(m.id); refresh(); }}
                    className="px-3 py-1.5 rounded-lg bg-destructive/15 text-destructive">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CHAPTER COMPLETION */}
        {tab === "chapter" && (
          <div className="space-y-3">
            <div className="bg-card rounded-2xl p-3 shadow-card border border-border space-y-2">
              <p className="text-[11px] font-bold text-muted-foreground">নতুন অধ্যায় ট্র্যাক করো</p>
              <div className="flex gap-2">
                <select value={chapForm.subject} onChange={(e) => setChapForm({ ...chapForm, subject: e.target.value })}
                  className="flex-1 px-2 py-2 rounded-xl border border-border bg-background text-xs">
                  {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <input value={chapForm.chapter} onChange={(e) => setChapForm({ ...chapForm, chapter: e.target.value })}
                  placeholder="অধ্যায়" className="flex-1 px-2 py-2 rounded-xl border border-border bg-background text-xs" />
                <button onClick={() => {
                  if (!chapForm.chapter.trim()) return;
                  upsertChapter(chapForm.subject, chapForm.chapter, {});
                  setChapForm({ subject: SUBJECTS[0], chapter: "" });
                  refresh();
                }}
                  className="px-3 rounded-xl gradient-primary text-primary-foreground text-xs font-bold">যোগ</button>
              </div>
            </div>
            {chapters.length === 0 ? <Empty text="কোনো অধ্যায় যোগ করা হয়নি" /> : chapters.map((c) => {
              const pct = chapterPercent(c);
              return (
                <div key={c.id} className="bg-card rounded-2xl p-3 shadow-card border border-border">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-foreground">{c.subject} — {c.chapter}</p>
                    <span className={`text-xs font-bold ${pct === 100 ? "text-emerald-500" : "text-primary"}`}>
                      {pct}% {pct === 100 ? "✓ Mastered" : ""}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mt-2">
                    <div className="h-full gradient-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 mt-2.5">
                    {KEYS.map(({ k, label }) => (
                      <button key={k} onClick={() => { upsertChapter(c.subject, c.chapter, { [k]: !c[k] } as any); refresh(); }}
                        className={`py-1.5 rounded-lg text-[10px] font-bold ${
                          c[k] ? "bg-emerald-500 text-white" : "bg-muted text-foreground"
                        }`}>
                        {c[k] ? "✓" : ""} {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* REVISION CYCLE */}
        {tab === "revision" && (
          <div className="space-y-3">
            <div className="bg-card rounded-2xl p-3 shadow-card border border-border space-y-2">
              <p className="text-[11px] font-bold text-muted-foreground">নতুন টপিক রিভিশন কিউতে — ১/৩/৭/১৫/৩০ দিন সাইকেল</p>
              <div className="flex gap-2">
                <input value={revTopic} onChange={(e) => setRevTopic(e.target.value)}
                  placeholder="টপিক / অধ্যায়" className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm" />
                <button onClick={() => {
                  if (!revTopic.trim()) return;
                  addRevision(revTopic);
                  setRevTopic(""); refresh();
                  toast({ title: "✅ রিভিশন কিউতে যোগ হয়েছে" });
                }}
                  className="px-3 rounded-xl gradient-primary text-primary-foreground text-xs font-bold">যোগ</button>
              </div>
            </div>
            {revs.length === 0 ? <Empty text="রিভিশন কিউ খালি" /> : revs.map((r) => {
              const isDue = r.nextDue <= Date.now();
              return (
                <div key={r.id} className={`rounded-2xl p-3 shadow-card border ${isDue ? "bg-amber-500/10 border-amber-500/40" : "bg-card border-border"}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-foreground">{r.topic}</p>
                    <span className="text-[10px] font-bold text-muted-foreground">cycle: {r.interval}d</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isDue ? "🔥 আজ রিভিশন করার সময়" : `পরবর্তী: ${new Date(r.nextDue).toLocaleDateString("bn-BD")}`}
                  </p>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => nav(`/chat?q=${encodeURIComponent("রিভিশন: " + r.topic + " এর গুরুত্বপূর্ণ পয়েন্ট দাও")}`)}
                      className="flex-1 py-1.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">এখন রিভাইজ</button>
                    <button onClick={() => { advanceRevision(r.id); refresh(); }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">✓ সম্পন্ন</button>
                    <button onClick={() => { removeRevision(r.id); refresh(); }}
                      className="px-3 py-1.5 rounded-lg bg-destructive/15 text-destructive">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

const Empty = ({ text }: { text: string }) => (
  <div className="bg-card rounded-2xl p-8 text-center text-xs text-muted-foreground shadow-card border border-border">
    {text}
  </div>
);

export default TrackerPage;
