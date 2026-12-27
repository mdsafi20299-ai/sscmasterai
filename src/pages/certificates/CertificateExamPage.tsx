import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock, Loader2, RotateCcw, Search, XCircle } from "lucide-react";
import CertificateShell from "@/components/certificates/CertificateShell";
import SafeMarkdown from "@/components/SafeMarkdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { supabase } from "@/integrations/supabase/client";
import { getEducationCertificateSubjects, SKILL_CERTIFICATE_GROUPS, certificateTypeLabel, type CertificateType } from "@/data/certificateSubjects";
import {
  issueCertificate, startCertificateExam, submitCertificateExam,
  type CertificateForm, type ExamResult, type StartedExam,
} from "@/lib/certificateApi";
import { canStartCertificateExam } from "../../../supabase/functions/_shared/certificate-scope";

const bn = (n: number) => n.toLocaleString("bn-BD");
const formatClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function CertificateExamPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { books, loading: booksLoading, error: booksError } = useSchoolLibrary();
  const [params, setParams] = useSearchParams();
  const type: CertificateType = params.get("type") === "skill" ? "skill" : "education";
  const subject = params.get("subject") ?? "";
  const filter = params.get("q") ?? "";

  const [exam, setExam] = useState<StartedExam | null>(null);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [current, setCurrent] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [form, setForm] = useState<CertificateForm | null>(null);
  const submittedRef = useRef(false);

  const profile = useQuery({
    queryKey: ["certificate-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name, age, student_class, education_type, student_group, ssc_batch, student_roll, district").eq("user_id", user!.id).maybeSingle();
      return data;
    },
  });

  const start = useMutation({
    mutationFn: () => startCertificateExam(type, subject),
    onSuccess: (data) => {
      submittedRef.current = false;
      setExam(data); setAnswers(Array(data.questions.length).fill(null)); setCurrent(0); setResult(null); setForm(null);
    },
  });
  const submit = useMutation({
    mutationFn: () => submitCertificateExam(exam!.attemptId, answers),
    onSuccess: (data) => { setResult(data); setExam(null); },
    onError: () => { submittedRef.current = false; },
  });
  const issue = useMutation({
    mutationFn: () => issueCertificate(result!.attemptId, form!),
    onSuccess: (cert) => {
      void queryClient.invalidateQueries({ queryKey: ["my-certificates"] });
      navigate(`/certificates/view/${encodeURIComponent(cert.certificate_code)}`, { replace: true });
    },
  });

  const remaining = exam ? new Date(exam.expiresAt).getTime() - now : 0;
  useEffect(() => {
    if (!exam) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [exam]);
  useEffect(() => {
    if (exam && remaining <= 0 && !submittedRef.current) { submittedRef.current = true; submit.mutate(); }
  }, [exam, remaining, submit]);

  const educationSubjects = useMemo(
    () => getEducationCertificateSubjects(profile.data?.student_class, profile.data?.education_type, profile.data?.student_group),
    [profile.data?.student_class, profile.data?.education_type, profile.data?.student_group],
  );
  const subjects = useMemo(() => {
    const groups = type === "education"
      ? [
          { category: `Class ${profile.data?.student_class ?? "—"} · ${profile.data?.education_type === "madrasa" ? "Madrasa" : "School"}${profile.data?.student_group ? " · " + profile.data.student_group : ""} · Textbooks`, skills: books.map((book) => book.title) },
          { category: "বিষয়ভিত্তিক পরীক্ষা · Subject Exams", skills: educationSubjects },
        ]
      : SKILL_CERTIFICATE_GROUPS;
    const q = filter.trim().toLowerCase();
    return groups.map((g) => ({ ...g, skills: g.skills.filter((s) => !q || s.toLowerCase().includes(q)) })).filter((g) => g.skills.length);
  }, [type, filter, educationSubjects, books, profile.data?.student_class, profile.data?.education_type, profile.data?.student_group]);
  const subjectMatchesProfile = type === "skill" || educationSubjects.includes(subject) || books.some((book) => book.title === subject);
  const canStartSelectedExam = canStartCertificateExam(type, profile.data?.student_class, profile.data?.education_type, profile.data?.student_group) && subjectMatchesProfile;

  const setParam = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });

  if (!user) {
    return <CertificateShell title={certificateTypeLabel(type)} back="/certificates/center"><div className="neo-soft rounded-2xl p-6 text-center text-sm text-muted-foreground">পরীক্ষা দিতে আগে Sign in করো।<div className="mt-3"><Button onClick={() => navigate("/auth")}>Sign in</Button></div></div></CertificateShell>;
  }

  // Exam in progress
  if (exam) {
    const q = exam.questions[current];
    const answered = answers.filter((a) => a !== null).length;
    return (
      <CertificateShell title={subject} subtitle={certificateTypeLabel(type)} back="/certificates/center">
        <div className="sticky top-0 z-10 -mx-4 mb-4 flex items-center justify-between gap-3 bg-background/90 px-4 py-2 backdrop-blur">
          <span className="text-xs font-semibold text-muted-foreground">প্রশ্ন {bn(current + 1)}/{bn(exam.questions.length)} · উত্তর {bn(answered)}</span>
          <span role="timer" aria-label="বাকি সময়" className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${remaining < 5 * 60_000 ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}`}><Clock className="h-4 w-4" />{formatClock(remaining)}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(answered / exam.questions.length) * 100}%` }} /></div>
        <section className="neo-soft mt-4 rounded-2xl p-4" aria-label={`প্রশ্ন ${current + 1}`}>
          <SafeMarkdown className="text-sm font-bold leading-relaxed text-foreground">{`${current + 1}. ${q.question}`}</SafeMarkdown>
          <div className="mt-4 grid gap-2" role="radiogroup">
            {q.options.map((option, i) => (
              <button key={i} type="button" role="radio" aria-checked={answers[current] === i} onClick={() => setAnswers((prev) => prev.map((a, idx) => (idx === current ? i : a)))}
                className={`rounded-xl border px-3 py-3 text-left text-sm transition ${answers[current] === i ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card text-foreground hover:border-primary/50"}`}>
                <span className="mr-2 font-bold">{["ক", "খ", "গ", "ঘ"][i]}.</span><SafeMarkdown className="inline-block align-top">{option}</SafeMarkdown>
              </button>
            ))}
          </div>
        </section>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="outline" disabled={current === 0} onClick={() => setCurrent(current - 1)}><ChevronLeft className="h-4 w-4" /> আগের</Button>
          {current < exam.questions.length - 1
            ? <Button onClick={() => setCurrent(current + 1)}>পরের <ChevronRight className="h-4 w-4" /></Button>
            : <Button onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>Submit Examination</Button>}
        </div>
        <nav aria-label="প্রশ্ন নেভিগেশন" className="mt-5 grid grid-cols-8 gap-1.5 sm:grid-cols-10">
          {exam.questions.map((_, i) => (
            <button key={i} type="button" aria-label={`প্রশ্ন ${i + 1}`} aria-current={i === current} onClick={() => setCurrent(i)}
              className={`h-8 rounded-md text-xs font-bold ${i === current ? "bg-primary text-primary-foreground" : answers[i] !== null ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>{i + 1}</button>
          ))}
        </nav>
        <Button variant="secondary" className="mt-5 w-full" onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>
          {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Submit Examination
        </Button>
        {submit.isError && <p role="alert" className="mt-2 text-center text-xs text-destructive">{(submit.error as Error).message}</p>}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>পরীক্ষা জমা দেবে?</AlertDialogTitle>
              <AlertDialogDescription>{bn(answered)}/{bn(exam.questions.length)}টি প্রশ্নের উত্তর দিয়েছো। জমা দেওয়ার পর আর পরিবর্তন করা যাবে না।</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>ফিরে যাও</AlertDialogCancel>
              <AlertDialogAction onClick={() => { submittedRef.current = true; submit.mutate(); }}>জমা দাও</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CertificateShell>
    );
  }

  // Certificate information form
  if (result?.passed && form) {
    const field = (key: keyof CertificateForm, label: string, required = false) => (
      <div className="space-y-1.5">
        <Label htmlFor={`cert-${key}`}>{label}{required ? " *" : ""}</Label>
        <Input id={`cert-${key}`} value={form[key]} required={required} maxLength={key === "extraInfo" ? 200 : key === "school" ? 120 : 80}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      </div>
    );
    return (
      <CertificateShell title="Certificate Information" subtitle={`${subject} · Grade ${result.grade}`} back="/certificates/center">
        <form className="neo-soft space-y-4 rounded-2xl p-4" onSubmit={(e) => { e.preventDefault(); issue.mutate(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("fullName", "পূর্ণ নাম", true)}
            {field("age", "বয়স")}
            {field("studentClass", "Class")}
            {field("sscBatch", "SSC Batch")}
            {field("studentRoll", "Roll Number")}
            {field("registrationNo", "Registration Number (যদি থাকে)")}
            {field("school", "School")}
            {field("district", "District")}
          </div>
          {field("extraInfo", "অতিরিক্ত তথ্য (ঐচ্ছিক)")}
          <dl className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3 text-xs sm:grid-cols-4">
            <div><dt className="text-muted-foreground">বিষয়/Skill</dt><dd className="font-bold text-foreground">{subject}</dd></div>
            <div><dt className="text-muted-foreground">নম্বর</dt><dd className="font-bold text-foreground">{result.correct}/{result.total}</dd></div>
            <div><dt className="text-muted-foreground">গ্রেড</dt><dd className="font-bold text-foreground">{result.grade}</dd></div>
            <div><dt className="text-muted-foreground">ধরন</dt><dd className="font-bold text-foreground">{certificateTypeLabel(type)}</dd></div>
          </dl>
          <p className="text-[11px] text-muted-foreground">নম্বর, গ্রেড ও তারিখ পরীক্ষার ফল থেকে সার্ভার নিজে বসাবে; এগুলো বদলানো যায় না।</p>
          {issue.isError && <p role="alert" className="text-xs text-destructive">{(issue.error as Error).message}</p>}
          <Button type="submit" className="w-full" disabled={issue.isPending || form.fullName.trim().length < 2}>
            {issue.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Submit & Generate Certificate
          </Button>
        </form>
      </CertificateShell>
    );
  }

  // Result screen
  if (result) {
    const durationMin = Math.max(1, Math.round((new Date(result.submittedAt).getTime() - new Date(result.startedAt).getTime()) / 60000));
    const wrong = result.total - result.correct;
    return (
      <CertificateShell title="পরীক্ষার ফল" subtitle={subject} back="/certificates/center">
        <section className={`neo-soft animate-in fade-in zoom-in-95 rounded-3xl p-6 text-center duration-500`}>
          {result.passed ? <CheckCircle2 className="mx-auto h-14 w-14 text-primary" /> : <XCircle className="mx-auto h-14 w-14 text-destructive" />}
          <h2 className="mt-3 text-lg font-extrabold text-foreground">{result.passed ? "Congratulations! You Have Successfully Passed!" : result.onTime ? "এবার পাস হয়নি — হাল ছেড়ো না!" : "সময় শেষ হওয়ার পর জমা হয়েছে"}</h2>
          <p className="mt-1 text-4xl font-black text-primary">{result.grade}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-left text-xs sm:grid-cols-4">
            {[
              ["শিক্ষার্থী", profile.data?.full_name || user.email || "—"], ["বিষয়/Skill", subject],
              ["মোট প্রশ্ন", bn(result.total)], ["সঠিক", bn(result.correct)], ["ভুল/বাদ", bn(wrong)],
              ["প্রাপ্ত নম্বর", `${bn(result.correct)}/${bn(result.total)}`], ["শতাংশ", `${bn(Math.round((result.correct / result.total) * 100))}%`],
              ["ফলাফল", result.passed ? "Pass" : "Fail"], ["তারিখ", new Date(result.submittedAt).toLocaleDateString("bn-BD")], ["সময় লেগেছে", `${bn(durationMin)} মিনিট`],
            ].map(([k, v]) => <div key={k} className="rounded-xl bg-muted/50 p-2"><dt className="text-muted-foreground">{k}</dt><dd className="truncate font-bold text-foreground">{v}</dd></div>)}
          </dl>
          {result.passed ? (
            <Button className="mt-6 w-full" onClick={() => setForm({
              fullName: profile.data?.full_name ?? "", age: profile.data?.age ? String(profile.data.age) : "",
              studentClass: profile.data?.student_class ? `Class ${profile.data.student_class}` : "", sscBatch: profile.data?.ssc_batch ?? "",
              studentRoll: profile.data?.student_roll ? String(profile.data.student_roll) : "", registrationNo: "", school: "",
              district: profile.data?.district ?? "", extraInfo: "",
            })}>Generate My Certificate</Button>
          ) : (
            <div className="mt-6 space-y-2">
              <p className="text-xs text-muted-foreground">পাস করতে ৪০-এর মধ্যে ১৫ লাগবে। আরও একটু অনুশীলন করে আবার চেষ্টা করো।</p>
              <Button className="w-full" onClick={() => start.mutate()} disabled={start.isPending || !canStartSelectedExam}>
                {start.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Retake Examination
              </Button>
              {start.isError && <p role="alert" className="text-xs text-destructive">{(start.error as Error).message}</p>}
            </div>
          )}
        </section>
      </CertificateShell>
    );
  }

  // Subject selection + start
  return (
    <CertificateShell title={certificateTypeLabel(type)} subtitle="বিষয় বা Skill বেছে নাও" back="/certificates/center">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="বিষয় খুঁজো" placeholder="খুঁজো…" value={filter} onChange={(e) => setParam("q", e.target.value)} className="pl-9" />
      </div>
      {type === "education" && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">প্রথমে তোমার Profile-এ নির্বাচিত Class ও School/Madrasa অনুযায়ী প্রকাশিত পাঠ্যবইগুলো দেখানো হচ্ছে। একটি বই বা বিষয় নির্বাচন করে পরীক্ষা শুরু করো।</p>}
      <div className="mt-5 space-y-5">
        {subjects.map((group) => (
          <section key={group.category}>
            <h2 className="mb-2 text-sm font-bold text-primary">{group.category}</h2>
            <div className="contents">
              {group.category.includes("Textbooks") ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {group.skills.map((s, index) => (
                    <button key={s} type="button" aria-pressed={subject === s} onClick={() => setParam("subject", s)}
                      className={`school-book-card group min-w-0 overflow-hidden rounded-2xl border text-left transition ${subject === s ? "border-primary ring-2 ring-primary/30 bg-primary/5" : "border-border bg-card hover:border-primary/50"}`}>
                      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-900 p-3">
                        <div className="absolute inset-2 rounded-xl border border-cyan-300/30" />
                        <div className="absolute right-3 top-3 rounded-full border border-cyan-200/40 bg-slate-950/50 px-2 py-1 text-[9px] font-bold tracking-wider text-cyan-100">SSC · AI</div>
                        <div className="relative flex flex-col items-center gap-2 text-center">
                          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-200/40 bg-cyan-300/10 text-cyan-100 shadow-lg shadow-cyan-500/20">
                            <BookOpen className="h-7 w-7" aria-hidden="true" />
                          </div>
                          <span className="text-[10px] font-extrabold tracking-[0.2em] text-cyan-100">TEXTBOOK</span>
                        </div>
                        <span className="absolute bottom-2 left-3 text-[9px] font-semibold text-white/75">BOOK {String(index + 1).padStart(2, "0")}</span>
                      </div>
                      <div className="min-h-[4.25rem] p-3">
                        <p className="line-clamp-2 text-xs font-bold leading-relaxed text-foreground">{s}</p>
                        <p className="mt-1 text-[10px] font-medium text-muted-foreground">Class {profile.data?.student_class} · {profile.data?.education_type === "madrasa" ? "Madrasa" : "School"}</p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {group.skills.map((s) => (
                    <button key={s} type="button" aria-pressed={subject === s} onClick={() => setParam("subject", s)}
                      className={`min-w-0 rounded-xl border px-3 py-3 text-left text-xs font-semibold transition ${subject === s ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground hover:border-primary/50"}`}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          </section>
        ))}
        {type === "education" && booksLoading && <p className="py-3 text-center text-xs text-muted-foreground">তোমার Class-এর বইগুলো লোড হচ্ছে…</p>}
        {type === "education" && booksError && <p role="alert" className="py-3 text-center text-xs text-destructive">{booksError}</p>}
        {subjects.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{type === "education" && !canStartCertificateExam(type, profile.data?.student_class, profile.data?.education_type) ? "প্রথমে Profile থেকে Class, School/Madrasa এবং প্রয়োজন হলে Academic Group নির্বাচন করো।" : "এই Class-এর জন্য কোনো বিষয় বা প্রকাশিত বই পাওয়া যায়নি।"}</p>}
      </div>
      {subject ? (
        <div className="sticky bottom-24 z-20 mt-6 rounded-2xl border border-border/70 bg-background/90 p-2 shadow-xl backdrop-blur-md">
          {type === "education" && !canStartSelectedExam && <p role="status" className="mb-2 text-center text-xs text-muted-foreground">{!subjectMatchesProfile ? "নির্বাচিত বিষয়টি তোমার Class ও শিক্ষাব্যবস্থার সঙ্গে মেলে না।" : "পরীক্ষা শুরু করতে Profile-এর Class, School/Madrasa ও প্রয়োজনীয় Academic Group সম্পূর্ণ করো।"}</p>}
          <Button className="exam-generate-button w-full shadow-lg" size="lg" disabled={start.isPending || !canStartSelectedExam} onClick={() => start.mutate()}>
            {start.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> ৪০টি প্রশ্ন তৈরি হচ্ছে…</> : <><BookOpen className="h-4 w-4" /> তোমার ৪০টি প্রশ্ন তৈরি করো</>}
          </Button>
          {start.isError && <p role="alert" className="mt-2 text-center text-xs text-destructive">{(start.error as Error).message}</p>}
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">একটি বই বা বিষয় নির্বাচন করলেই এখানে ৪০টি প্রশ্ন তৈরির বাটন দেখা যাবে।</p>
      )}
    </CertificateShell>
  );
}
