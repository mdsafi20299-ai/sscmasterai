import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, FileText, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { fetchContent, AppContentRow, ContentQuestion } from "@/lib/adminContent";
import SafeMarkdown from "@/components/SafeMarkdown";

const ModelTestsPage = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<AppContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<AppContentRow | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetchContent("model_test")
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const questions: ContentQuestion[] = (open?.payload?.questions ?? []) as ContentQuestion[];
  const score = questions.reduce((acc, q, i) => (q.answer && answers[i] === q.answer ? acc + 1 : acc), 0);

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-24">
      <div className="gradient-hero px-5 pt-6 pb-6 rounded-b-3xl">
        <button onClick={() => (open ? setOpen(null) : navigate("/"))} className="flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-lg font-black text-primary-foreground">{open ? open.title : "📄 Model Test (Admin)"}</h1>
        <p className="text-[11px] text-primary-foreground/80">
          {open ? open.subject ?? "SSC Master AI" : "Admin App থেকে প্রকাশিত সব মডেল টেস্ট"}
        </p>
      </div>

      <div className="px-5 -mt-4 space-y-3">
        {loading && (
          <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        )}

        {!loading && !open && rows.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-10">এখনো কোনো মডেল টেস্ট প্রকাশ করা হয়নি।</p>
        )}

        {!open && rows.map((r, i) => (
          <motion.button key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
            onClick={() => { setOpen(r); setAnswers({}); setSubmitted(false); }}
            className="w-full rainbow-border rounded-2xl p-3.5 bg-card flex items-center gap-3 text-left active:scale-[0.99]">
            <span className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-bold text-foreground leading-tight">{r.title}</span>
              <span className="block text-[10px] text-muted-foreground">
                {r.subject ?? "General"} • {((r.payload?.questions as ContentQuestion[]) ?? []).length} প্রশ্ন
              </span>
            </span>
          </motion.button>
        ))}

        {open && (
          <div className="space-y-3">
            {open.description && <p className="text-xs text-muted-foreground">{open.description}</p>}
            {questions.map((q, i) => (
              <div key={i} className="rainbow-border rounded-2xl p-3.5 bg-card">
                <SafeMarkdown className="text-[13px] font-bold text-foreground">{`${i + 1}. ${q.q}`}</SafeMarkdown>
                <div className="mt-2 space-y-1.5">
                  {(q.options ?? []).map((op) => {
                    const chosen = answers[i] === op;
                    const correct = submitted && q.answer === op;
                    const wrong = submitted && chosen && q.answer !== op;
                    return (
                      <button key={op} disabled={submitted}
                        onClick={() => setAnswers((a) => ({ ...a, [i]: op }))}
                        className={`w-full text-left text-[12px] px-3 py-2 rounded-xl border transition-colors flex items-center gap-2 ${
                          correct ? "border-primary bg-primary/10" : wrong ? "border-destructive bg-destructive/10" : chosen ? "border-primary" : "border-border"
                        }`}>
                        {correct && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                        {wrong && <XCircle className="w-3.5 h-3.5 text-destructive" />}
                        <SafeMarkdown className="min-w-0 flex-1 text-foreground">{op}</SafeMarkdown>
                      </button>
                    );
                  })}
                </div>
                {submitted && q.explanation && (
                  <SafeMarkdown className="mt-2 text-[11px] text-muted-foreground">{`💡 ${q.explanation}`}</SafeMarkdown>
                )}
              </div>
            ))}

            {questions.length > 0 && (
              <button onClick={() => setSubmitted(true)} disabled={submitted}
                className="w-full py-3 rounded-xl gradient-primary text-primary-foreground text-sm font-bold disabled:opacity-60">
                {submitted ? `স্কোর: ${score}/${questions.length}` : "উত্তর জমা দাও"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModelTestsPage;
