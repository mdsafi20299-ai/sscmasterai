import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Braces, CheckCircle2, Download, Layers3, Play, TerminalSquare } from "lucide-react";

type Stage = { id: number; group: string; title: string; description: string; topics: string[]; starter: string; output: string };
export const PROGRAMMING_STAGES: Stage[] = [
  { id: 1, group: "LANGUAGE FOUNDATIONS", title: "Programming Languages ও Web-এর ভিত্তি", description: "জনপ্রিয় ভাষা, তাদের কাজ এবং কোন কাজে কোন ভাষা বেছে নেবে তা বোঝো।", topics: ["HTML — পেজের structure", "CSS — design ও layout", "JavaScript / TypeScript — browser logic", "Python — general programming ও automation", "Java, C, C++, C# ও Go — software/backend ecosystem"], starter: "// প্রথমে ভাষা বাছাইয়ের কারণ লিখো\n// Project: একটি ছোট learning website\n// Frontend: HTML + CSS + JavaScript", output: "একটি project-এর জন্য উপযুক্ত language stack বেছে নেওয়া।" },
  { id: 2, group: "FRONTEND · 1/3", title: "HTML ও Semantic Page Structure", description: "একটি accessible web page-এর অর্থপূর্ণ কাঠামো তৈরি করো।", topics: ["HTML document structure", "Semantic elements: header, main, section, footer", "Forms, labels ও validation basics", "Accessible links ও images"], starter: "<main>\n  <h1>আমার প্রথম ওয়েব পেজ</h1>\n  <p>নিজের পরিচিতি লিখো।</p>\n</main>", output: "Semantic HTML দিয়ে একটি পরিচিতি পেজ।" },
  { id: 3, group: "FRONTEND · 2/3", title: "CSS, Responsive Design ও Layout", description: "নিজে CSS লিখে mobile ও desktop-এ মানানসই interface বানাও।", topics: ["Selectors, box model ও units", "Flexbox ও CSS Grid", "Responsive breakpoints", "Typography, color ও focus states"], starter: "body {\n  font-family: system-ui, sans-serif;\n  margin: 0;\n  padding: 1rem;\n}\n\nmain {\n  max-width: 60rem;\n  margin: auto;\n}", output: "Mobile-first responsive layout।" },
  { id: 4, group: "FRONTEND · 3/3", title: "JavaScript, TypeScript ও UI Framework", description: "Page-কে interactive করো এবং component ভিত্তিক frontend বুঝো।", topics: ["Variables, functions, arrays ও objects", "DOM, events ও forms", "Async JavaScript ও fetch", "TypeScript, React components, props ও state"], starter: "const button = document.querySelector('button');\nbutton?.addEventListener('click', () => {\n  console.log('নিজে code চালিয়ে দেখো');\n});", output: "Event-driven interactive UI-এর পরিকল্পনা ও code।" },
  { id: 5, group: "BACKEND · 1/3", title: "Backend Fundamentals ও Server", description: "Server কীভাবে request গ্রহণ করে এবং business logic চালায় তা শেখো।", topics: ["Client–server model", "Node.js / Python backend overview", "Routes, controllers ও services", "Environment variables ও configuration"], starter: "// Pseudocode — backend route\nGET /api/hello\n  return { message: 'Hello from server' }", output: "একটি ছোট backend service-এর route map।" },
  { id: 6, group: "BACKEND · 2/3", title: "Authentication, Validation ও Security", description: "নিরাপদ input handling, session এবং permission-এর ভিত্তি শেখো।", topics: ["Request validation ও error handling", "Authentication বনাম authorization", "Password hashing ও session concepts", "Rate limiting, CORS ও secret management"], starter: "// Server-side validation sketch\nfunction validateName(value) {\n  return typeof value === 'string' && value.trim().length >= 2;\n}", output: "একটি নিরাপদ request-validation checklist।" },
  { id: 7, group: "BACKEND · 3/3", title: "Backend Architecture ও Testing", description: "Maintainable server code, testing এবং deployment-এর ভিত্তি তৈরি করো।", topics: ["MVC / layered architecture", "Unit ও integration test", "Logging ও observability basics", "Build, environment ও deployment concepts"], starter: "// Test case plan\n// Given: valid request\n// When: endpoint is called\n// Then: expected status and response are returned", output: "একটি endpoint-এর test plan ও architecture diagram notes।" },
  { id: 8, group: "DATABASE · 1/3", title: "Database Fundamentals ও SQL", description: "Relational database, table, row, column এবং SQL query শেখো।", topics: ["Relational database concepts", "Tables, data types ও constraints", "SELECT, INSERT, UPDATE, DELETE", "Filtering, sorting ও joins"], starter: "CREATE TABLE students (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL\n);\n\nSELECT id, name FROM students;", output: "একটি ছোট relational schema ও SQL query।" },
  { id: 9, group: "DATABASE · 2/3", title: "Relations, Design ও Data Integrity", description: "Database design করে duplicate ও inconsistent data কমাও।", topics: ["Primary key ও foreign key", "One-to-one, one-to-many, many-to-many", "Normalization basics", "Indexes, transactions ও constraints"], starter: "-- Example relationship\nCREATE TABLE courses (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL\n);\n\n-- Add a student_courses join table in your design", output: "ERD-style relationship plan ও integrity rules।" },
  { id: 10, group: "DATABASE · 3/3 + API", title: "REST API, Integration ও Full-stack Delivery", description: "Frontend, backend ও database-কে API দিয়ে যুক্ত করে পুরো flow বুঝো।", topics: ["REST resource ও HTTP methods", "JSON request/response ও status codes", "API validation, pagination ও error format", "Connect frontend → backend → database", "API documentation, testing ও deployment checklist"], starter: "// REST API contract\nGET /api/students\n200 OK\n{\n  \"data\": [{ \"id\": 1, \"name\": \"Amina\" }]\n}", output: "একটি documented REST API contract ও end-to-end data flow।" },
];

const METHODS = [
  { key: "guide", title: "Concept Guide", detail: "ছোট পাঠ, সংজ্ঞা ও চিত্রভিত্তিক ব্যাখ্যা", icon: BookOpen },
  { key: "example", title: "Worked Examples", detail: "নিজে পড়ে ধাপে ধাপে code example বোঝো", icon: Braces },
  { key: "editor", title: "Code Notebook", detail: "নিজের code লিখে draft export করো", icon: TerminalSquare },
  { key: "practice", title: "Practice Tasks", detail: "নির্দেশনা দেখে নিজে task সম্পন্ন করো", icon: CheckCircle2 },
];

export default function ProgrammingMasterPage() {
  const navigate = useNavigate();
  const [active, setActive] = useState(1);
  const [method, setMethod] = useState("guide");
  const [draft, setDraft] = useState(PROGRAMMING_STAGES[0].starter);
  const stage = useMemo(() => PROGRAMMING_STAGES.find((item) => item.id === active) ?? PROGRAMMING_STAGES[0], [active]);
  const downloadDraft = () => {
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ssc-coding-step-${active}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <main className="mx-auto grid min-h-[100dvh] w-full max-w-6xl gap-5 px-4 pb-10 pt-5 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
        <aside className="space-y-4">
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold"><ArrowLeft className="h-4 w-4" /> ফিরে যাও</button>
          <div className="space-y-1">
            <p className="text-[10px] font-bold tracking-[.18em] text-primary">SSC MASTER AI · SELF LEARNING</p>
            <h1 className="text-2xl font-black tracking-tight">Coding Master Path</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">AI ছাড়া নিজে পড়ো, code লেখো, অনুশীলন করো এবং নিজের শেখা যাচাই করো।</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between text-xs"><span className="font-semibold">১০টি ধাপ</span><span className="tabular-nums text-muted-foreground">{active}/10</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${active * 10}%` }} /></div>
          </div>
          <nav aria-label="Coding learning steps" className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {PROGRAMMING_STAGES.map((item) => <button key={item.id} type="button" onClick={() => { setActive(item.id); setMethod("guide"); setDraft(item.starter); }} aria-current={active === item.id ? "step" : undefined} className={`flex min-w-0 items-center gap-2 rounded-lg border p-2.5 text-left transition-colors ${active === item.id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/60"}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-bold tabular-nums">{String(item.id).padStart(2, "0")}</span>
              <span className="min-w-0"><span className="block text-[9px] font-bold text-primary">{item.group}</span><span className="block truncate text-[11px] font-semibold">{item.title}</span></span>
            </button>)}
          </nav>
        </aside>
        <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <p className="text-[10px] font-bold tracking-widest text-primary">STEP {String(stage.id).padStart(2, "0")} / 10 · {stage.group}</p>
            <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">{stage.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{stage.description}</p>
            <div className="mt-4 flex flex-wrap gap-2">{stage.topics.map((topic) => <span key={topic} className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11px]">{topic}</span>)}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {METHODS.map((item) => { const Icon = item.icon; return <button key={item.key} type="button" onClick={() => setMethod(item.key)} aria-pressed={method === item.key} className={`rounded-xl border p-3 text-left transition-colors ${method === item.key ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/50"}`}><Icon className="h-4 w-4 text-primary" /><span className="mt-2 block text-xs font-bold">{item.title}</span><span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">{item.detail}</span></button>; })}
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            {method === "guide" && <><div className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /><h3 className="text-sm font-bold">নিজে পড়ে শেখো</h3></div><p className="mt-3 text-sm leading-relaxed">প্রথমে এই ধাপের topic-গুলো একে একে পড়ো। প্রতিটি term-এর অর্থ নিজের ভাষায় লিখে রাখো এবং পরের ধাপে যাওয়ার আগে আগের ধারণা বুঝেছ কি না যাচাই করো।</p><ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-muted-foreground">{stage.topics.map((topic) => <li key={topic}>{topic}</li>)}</ol></>}
            {method === "example" && <><div className="flex items-center gap-2"><Layers3 className="h-4 w-4 text-primary" /><h3 className="text-sm font-bold">Worked Example</h3></div><p className="mt-3 text-sm">এই ধাপে লক্ষ্য রাখবে:</p><p className="mt-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed">{stage.output}</p><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Example-টি নিজে পড়ে প্রতিটি অংশের কাজ ব্যাখ্যা করো। তারপর একই ধারণা ব্যবহার করে নিজের উদাহরণ তৈরি করো।</p><pre className="mt-3 overflow-x-auto rounded-lg bg-zinc-950 p-4 text-xs text-zinc-100"><code>{stage.starter}</code></pre></>}
            {method === "editor" && <><div className="flex items-center gap-2"><TerminalSquare className="h-4 w-4 text-primary" /><h3 className="text-sm font-bold">নিজের Code Notebook</h3></div><p className="mt-2 text-xs text-muted-foreground">এখানে নিজের code বা notes লিখে রাখো। এই notebook code execute করে না; নিরাপদে draft তৈরি ও export করতে দেয়।</p><textarea value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck={false} aria-label="নিজের code লিখো" className="mt-3 min-h-64 w-full resize-y rounded-xl border border-border bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-100 outline-none focus-visible:ring-2 focus-visible:ring-primary" /><button type="button" onClick={downloadDraft} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"><Download className="h-4 w-4" /> Draft Export</button></>}
            {method === "practice" && <><div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /><h3 className="text-sm font-bold">নিজে Practice করো</h3></div><p className="mt-3 text-sm font-semibold">{stage.output}</p><p className="mt-2 text-xs leading-relaxed text-muted-foreground">নিজে একটি ছোট deliverable তৈরি করো। তারপর নিচের checklist দিয়ে যাচাই করো।</p><ul className="mt-3 space-y-2 text-xs">{["কাজের উদ্দেশ্য নিজের ভাষায় লিখেছি", "প্রতিটি topic-এর একটি উদাহরণ তৈরি করেছি", "ভুল বা অসম্পূর্ণ অংশ নিজে সংশোধন করেছি", "পরের ধাপে যাওয়ার আগে ফলাফল review করেছি"].map((item) => <li key={item} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />{item}</li>)}</ul></>}
          </div>
          <div className="flex flex-wrap justify-between gap-2"><button type="button" disabled={active === 1} onClick={() => { setActive((value) => value - 1); setMethod("guide"); }} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold disabled:opacity-40">আগের ধাপ</button><button type="button" disabled={active === 10} onClick={() => { setActive((value) => value + 1); setMethod("guide"); setDraft(PROGRAMMING_STAGES[active].starter); }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground disabled:opacity-40">পরের ধাপ <Play className="h-3.5 w-3.5" /></button></div>
        </section>
      </main>
    </div>
  );
}
