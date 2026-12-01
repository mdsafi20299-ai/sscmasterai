import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTrial } from "@/contexts/TrialContext";
import { boards, chapters, groups, questionTypes, subjects, years, type SubjectGroup } from "@/data/sscData";
import { fetchContent, type AppContentRow, type ContentQuestion } from "@/lib/adminContent";
import { getQuestionTypeFromParam, isVerifiedOfficialQuestionSource } from "@/lib/questionBankRules";

type QuestionSource = "board" | "school" | "cadet" | "unknown";
type QuestionMetadata = {
  source: QuestionSource;
  board: string;
  year: string;
  group: SubjectGroup | "unknown";
  chapter: string;
  topic: string;
  questionType: string;
  verifiedOfficial: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textValue = (value: unknown): string => typeof value === "string" ? value.trim() : "";

const getMetadata = (row: AppContentRow): QuestionMetadata => {
  const payload = row.payload;
  const rawSource = textValue(payload.source).toLowerCase();
  const source: QuestionSource = rawSource.includes("cadet")
    ? "cadet"
    : rawSource.includes("school")
      ? "school"
      : rawSource.includes("board")
        ? "board"
        : "unknown";
  const subject = row.subject ?? textValue(payload.subject);
  const subjectGroup = subjects.find((item) => item.name === subject)?.group;
  const rawGroup = textValue(payload.group).toLowerCase();
  const group = groups.find((item) => item.id === rawGroup || item.name.toLowerCase() === rawGroup)?.id ?? subjectGroup ?? "unknown";

  return {
    source,
    board: textValue(payload.board),
    year: textValue(payload.year),
    group,
    chapter: textValue(payload.chapter),
    topic: textValue(payload.topic),
    questionType: textValue(payload.questionType ?? payload.qtype).toLowerCase(),
    verifiedOfficial: isVerifiedOfficialQuestionSource(payload),
  };
};

const sourceLabel = (source: QuestionSource) => ({
  board: "বোর্ড",
  school: "স্কুল",
  cadet: "ক্যাডেট কলেজ",
  unknown: "Admin-published resource",
}[source]);

const parseQuestions = (row: AppContentRow): ContentQuestion[] => {
  const questions = row.payload.questions;
  if (!Array.isArray(questions)) return [];
  return questions.filter((question): question is ContentQuestion =>
    isRecord(question) && typeof question.q === "string",
  );
};

const QuestionsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { requireAccess } = useTrial();
  const [rows, setRows] = useState<AppContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AppContentRow | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<"all" | SubjectGroup>("all");
  const [subject, setSubject] = useState("all");
  const [chapter, setChapter] = useState("all");
  const [board, setBoard] = useState("all");
  const [year, setYear] = useState("all");
  const [source, setSource] = useState("all");
  const [questionType, setQuestionType] = useState(() => getQuestionTypeFromParam(searchParams.get("type")));
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchContent("question_bank")
      .then((content) => { if (active) setRows(content); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => { setPage(0); }, [query, group, subject, chapter, board, year, source, questionType]);
  useEffect(() => { setQuestionType(getQuestionTypeFromParam(searchParams.get("type"))); }, [searchParams]);

  const availableSubjects = subjects.filter((item) => group === "all" || item.group === group);
  const selectedSubject = subjects.find((item) => item.name === subject);
  const availableChapters = selectedSubject ? chapters[selectedSubject.id] ?? [] : [];

  const filteredRows = useMemo(() => rows.filter((row) => {
    const metadata = getMetadata(row);
    const rowSubject = row.subject ?? textValue(row.payload.subject);
    const text = `${row.title} ${row.description ?? ""} ${rowSubject} ${metadata.chapter} ${metadata.topic}`.toLocaleLowerCase();
    return (!query.trim() || text.includes(query.trim().toLocaleLowerCase()))
      && (group === "all" || metadata.group === group)
      && (subject === "all" || rowSubject === subject)
      && (chapter === "all" || metadata.chapter === chapter)
      && (board === "all" || metadata.board === board)
      && (year === "all" || metadata.year === year)
      && (source === "all" || metadata.source === source)
      && (questionType === "all" || metadata.questionType === questionType);
  }), [rows, query, group, subject, chapter, board, year, source, questionType]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / 20));
  const visibleRows = filteredRows.slice(page * 20, page * 20 + 20);
  const selectedQuestions = selectedRecord ? parseQuestions(selectedRecord) : [];

  const openGeneratedPractice = () => {
    if (requireAccess()) navigate("/exam");
  };

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-3 px-5 pb-5 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-primary-foreground/70">SSC শেখা ও অনুশীলন</p>
          <h1 className="text-xl font-bold text-primary-foreground">প্রশ্নব্যাংক</h1>
        </div>
        <BookOpen className="h-6 w-6 text-primary-foreground" aria-hidden="true" />
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5">
        <section className="flex flex-wrap items-end gap-3 border-b border-border pb-4" aria-label="প্রশ্ন খোঁজা ও বাছাই">
          <label className="min-w-[220px] flex-1 text-xs font-semibold text-muted-foreground">
            প্রশ্ন বা বিষয় খুঁজো
            <span className="relative mt-1 block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="বিষয়, অধ্যায় বা প্রশ্ন" /></span>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-44">গ্রুপ
            <Select value={group} onValueChange={(value) => { setGroup(value as "all" | SubjectGroup); setSubject("all"); setChapter("all"); }}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব গ্রুপ</SelectItem>{groups.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-52">বিষয়
            <Select value={subject} onValueChange={(value) => { setSubject(value); setChapter("all"); }}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব বিষয়</SelectItem>{availableSubjects.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-52">অধ্যায়
            <Select value={chapter} onValueChange={setChapter}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব অধ্যায়</SelectItem>{availableChapters.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-40">বোর্ড
            <Select value={board} onValueChange={setBoard}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব বোর্ড</SelectItem>{boards.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-32">সাল
            <Select value={year} onValueChange={setYear}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব সাল</SelectItem>{years.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-44">উৎস
            <Select value={source} onValueChange={setSource}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব উৎস</SelectItem><SelectItem value="board">বোর্ড</SelectItem><SelectItem value="school">স্কুল</SelectItem><SelectItem value="cadet">ক্যাডেট কলেজ</SelectItem></SelectContent></Select>
          </label>
          <label className="w-full text-xs font-semibold text-muted-foreground sm:w-40">প্রশ্নের ধরন
            <Select value={questionType} onValueChange={setQuestionType}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব ধরন</SelectItem>{questionTypes.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
          </label>
        </section>

        <section className="space-y-3" aria-label="প্রকাশিত প্রশ্ন">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div><h2 className="text-base font-bold text-foreground">প্রকাশিত প্রশ্ন ও রিসোর্স</h2><p className="text-xs text-muted-foreground">{loading ? "লোড হচ্ছে…" : `${filteredRows.length}টি ফলাফল`}</p></div>
            <Button type="button" variant="outline" onClick={openGeneratedPractice} className="min-h-9 whitespace-normal">
              AI অনুশীলন পরীক্ষা <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>

          {loadError && <p role="alert" className="border-l-2 border-destructive py-2 pl-3 text-sm text-destructive">প্রকাশিত প্রশ্ন আনা যায়নি। আবার চেষ্টা করো।</p>}
          {!loading && !loadError && filteredRows.length === 0 && (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm font-semibold text-foreground">এই বাছাইয়ে কোনো প্রশ্ন প্রকাশিত নেই।</p>
              <p className="mx-auto max-w-xl text-xs leading-relaxed text-muted-foreground">পুরোনো বোর্ড, স্কুল বা ক্যাডেট কলেজের প্রশ্ন কেবল Admin-প্রকাশিত উৎস থেকে দেখানো হবে। এখানে বানানো প্রশ্নকে আসল বিগত প্রশ্ন বলা হবে না।</p>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {visibleRows.map((row) => {
              const metadata = getMetadata(row);
              return (
                <article key={row.id} className="border border-border bg-card p-4">
                  <button type="button" onClick={() => setSelectedRecord(row)} className="w-full text-left">
                    <p className="text-sm font-bold text-foreground">{row.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{(row.subject ?? textValue(row.payload.subject)) || "SSC"}{metadata.chapter ? ` · ${metadata.chapter}` : ""}</p>
                    {row.description && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{row.description}</p>}
                    <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-muted-foreground">
                      <span>{sourceLabel(metadata.source)}</span>{metadata.board && <span>· {metadata.board}</span>}{metadata.year && <span>· {metadata.year}</span>}{metadata.topic && <span>· {metadata.topic}</span>}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold text-primary">{metadata.verifiedOfficial ? "প্রকাশিত উৎসে যাচাইকৃত" : "Admin-published · উৎস যাচাই করা নয়"}</p>
                  </button>
                </article>
              );
            })}
          </div>

          {filteredRows.length > 20 && <nav className="flex items-center justify-between border-t border-border pt-3" aria-label="ফলাফলের পৃষ্ঠা">
            <Button type="button" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>আগের</Button>
            <span className="text-xs text-muted-foreground">{page + 1} / {pageCount}</span>
            <Button type="button" variant="outline" size="sm" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}>পরের</Button>
          </nav>}
        </section>

        {selectedRecord && <section className="space-y-4 border-t border-border pt-5" aria-label="প্রশ্নের বিস্তারিত">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="break-words text-lg font-bold text-foreground">{selectedRecord.title}</h2><p className="mt-1 text-xs text-muted-foreground">{(selectedRecord.subject ?? textValue(selectedRecord.payload.subject)) || "SSC"}</p></div>
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedRecord(null)}>বন্ধ করো</Button>
          </div>
          {selectedRecord.description && <p className="text-sm leading-relaxed text-muted-foreground">{selectedRecord.description}</p>}
          {selectedQuestions.length === 0 && <p className="text-sm text-muted-foreground">এই রিসোর্সে আলাদা প্রশ্ন তালিকা সংযুক্ত নেই।</p>}
          <div className="space-y-3">
            {selectedQuestions.map((question, index) => <details key={`${selectedRecord.id}-${index}`} className="border-b border-border py-3">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">{index + 1}. {question.q}</summary>
              {question.options && <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-muted-foreground">{question.options.map((option) => <li key={option}>{option}</li>)}</ul>}
              {question.answer && <p className="mt-3 text-xs text-foreground"><span className="font-bold text-primary">উত্তর:</span> {question.answer}</p>}
              {question.explanation && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{question.explanation}</p>}
            </details>)}
          </div>
        </section>}
      </main>
    </AppLayout>
  );
};

export default QuestionsPage;