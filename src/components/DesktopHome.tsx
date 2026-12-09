import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Award, Bell, BookOpen, Home, ListChecks, History, MessageSquare, Mic, Image, Code, Menu, X, User, Search, ChevronLeft, Box, GraduationCap, Video, Megaphone, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import StudyTimer from "@/components/StudyTimer";
import HomeAdCarousel from "@/components/HomeAdCarousel";
import appLogo from "@/assets/app-logo.png";
import banner from "@/assets/study-banner.png.asset.json";
import { HomeFeatureIcon } from "@/components/HomeFeatureIcon";
import { GRAMMAR_RULES_PATH } from "@/data/grammarCurriculum";

type Feature = { n: number; label: string; route: string; icon: string; category: string; description: string };
const STUDY_NAV = [
  { label: "হোম", path: "/", icon: Home }, { label: "সব বই", path: "/all-books", icon: BookOpen },
  { label: "প্রশ্ন ব্যাংক", path: "/questions", icon: ListChecks }, { label: "মডেল টেস্ট", path: "/exam", icon: ListChecks },
  { label: "ডেইলি কুইজ", path: "/exam?mode=daily", icon: ListChecks }, { label: "পরীক্ষার ইতিহাস", path: "/profile/exams", icon: History },
  { label: "Certificate", path: "/certificates", icon: Award },
  { label: "Grammar Rules", path: GRAMMAR_RULES_PATH, icon: BookOpen },
];
const AI_NAV = [
  { label: "Ask AI", path: "/chat?mode=ask", icon: MessageSquare }, { label: "Voice Chat", path: "/chat?mode=ask&action=voice", icon: Mic },
  { label: "AI Image Create", path: "/image-create", icon: Image }, { label: "AI Coder", path: "/coder", icon: Code },
  { label: "3D Learning Lab", path: "/learning-lab", icon: Box },
  { label: "AI Learning", path: "/learning-lab/curriculum", icon: BookOpen },
  { label: "AI Skills", path: "/skills-hub", icon: GraduationCap },
  { label: "Vibe Coding", path: "/skills/vibe-coding-mastery", icon: Code },
  { label: "Video Editing", path: "/skills/video-editing", icon: Video },
  { label: "Affiliate Marketing", path: "/skills/affiliate-marketing-professional-mastery", icon: LinkIcon },
  { label: "Online Marketing", path: "/skills/complete-online-marketing-mastery", icon: Megaphone },
];
const MAIN_ORDER = [0, 1, 2, 3, 4, 5, 6, 6.1, 6.2, 8, 9, 7, 36];
const AI_ORDER = [10, 11, 12, 13, 14, 15];
const CERTIFICATE_ORDER = [34, 35];
export default function DesktopHome({ options }: { options: Feature[] }) {
  const { user } = useAuth();
  const { books, studentClass } = useSchoolLibrary();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const resolve = (option: Feature): Feature => ({ ...option,
    ...(option.n === 2 ? { label: "নোটস লিখে", route: "/notes" } : {}),
    ...(option.n === 3 ? { label: "SSC সাজেশন প্রশ্ন", route: "/questions?filter=suggestion" } : {}),
    ...(option.n === 13 ? { label: `All Books${studentClass ? ` (${books.length})` : ""}` } : {}),
  });
  const arranged = options.map(resolve);
  const groups = [
    { name: "পড়াশোনা ও দক্ষতা", ids: MAIN_ORDER }, { name: "Certificate", ids: CERTIFICATE_ORDER }, { name: "AI টুলস", ids: AI_ORDER },
    { name: "আরও সুবিধা", ids: arranged.filter((item) => ![...MAIN_ORDER, ...CERTIFICATE_ORDER, ...AI_ORDER].includes(item.n)).map((item) => item.n) },
  ];
  const goSearch = () => { if (search.trim()) navigate(`/chat?mode=ask&q=${encodeURIComponent(search.trim())}`); };
  return <div className={`desktop-home ${collapsed ? "desktop-home--collapsed" : ""}`}>
    <header className="desktop-home-header gradient-hero flex items-center gap-4 px-6 py-4">
      <Button variant="ghost" size="icon" aria-label="সাইডবার খুলুন বা বন্ধ করুন" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className="text-primary-foreground"><Menu /></Button>
      <img src={appLogo} alt="" className="h-11 w-11 rounded-lg" /><div className="min-w-0"><h1 className="text-xl font-bold text-primary-foreground">SSC Master AI</h1><p className="text-xs text-primary-foreground/85">{user?.user_metadata?.full_name || "Student"} · {user?.email || "Guest"}</p></div>
      <div className="ml-auto flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <div className="flex flex-col items-center gap-2">
            <Button size="icon" variant="ghost" aria-label="নোটিফিকেশন খোলো" className="h-9 w-9 text-primary-foreground" onClick={() => navigate("/notifications")}><Bell className="h-4 w-4" /></Button>
            <StudyTimer compact />
          </div>
          <Button size="icon" variant="ghost" aria-label="সাইডবার বন্ধ করো" className="text-primary-foreground" onClick={() => setCollapsed(true)}><X /></Button>
          <Button size="icon" variant="ghost" aria-label="প্রোফাইল খোলো" className="text-primary-foreground" onClick={() => navigate("/profile")}><User /></Button>
        </div>
      </div>
    </header>
    <aside className="desktop-home-sidebar border-r border-border bg-card/75 px-3 py-6 backdrop-blur-xl" aria-label="ডেস্কটপ মেনু">
      {[{ title: "পড়াশোনা", items: STUDY_NAV }, { title: "AI টুলস", items: AI_NAV }].map((group) => <section key={group.title} className="mb-7 space-y-1"><h2 className={`mb-3 px-3 text-xs font-bold text-muted-foreground ${collapsed ? "sr-only" : ""}`}>{group.title}</h2>{group.items.map((item) => <Button key={item.path} variant="ghost" title={item.label} onClick={() => navigate(item.path)} className={`w-full justify-start gap-3 ${location.pathname === item.path ? "bg-primary/15 text-primary" : "text-foreground"}`}><item.icon className="h-4 w-4 shrink-0" /><span className={collapsed ? "sr-only" : ""}>{item.label}</span></Button>)}</section>)}
      <Button variant="ghost" size="icon" aria-label="সাইডবার ভাঁজ করো" onClick={() => setCollapsed(!collapsed)}><ChevronLeft className={collapsed ? "rotate-180" : ""} /></Button>
    </aside>
    <main className="desktop-home-main min-w-0 space-y-6 px-6 py-6 pb-32">
      <h2 className="text-base font-bold text-foreground">⚡ মূল ফিচারসমূহ</h2>
      <section className="desktop-study-banner relative mx-1.5 overflow-hidden rounded-lg">
        <img src={banner.url} alt="পাঠ্যবই, মাইক্রোস্কোপ ও পৃথিবীর মডেল" className="absolute inset-0 h-full w-full object-cover" />
        <div className="relative z-10 max-w-xl space-y-4 p-6"><p className="text-xs font-semibold text-muted-foreground">{studentClass ? `Class ${studentClass} · NCTB ২০২৬` : "তোমার পড়াশোনার সঙ্গী"}</p><h2 className="text-2xl font-bold text-foreground">{studentClass && studentClass < 9 ? `Class ${studentClass} পাঠ প্রস্তুতি` : "SSC পরীক্ষার প্রস্তুতি"}</h2>
          <div className="flex items-center gap-2"><Input aria-label="যেকোনো প্রশ্ন খুঁজো" placeholder="যেকোনো প্রশ্ন খুঁজো…" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") goSearch(); }} className="bg-card" /><Button size="icon" aria-label="প্রশ্ন অনুসন্ধান" onClick={goSearch}><Search className="h-4 w-4" /></Button></div>
        </div>
      </section>
      {groups.map((group, groupIndex) => <section key={group.name} className="space-y-4"><h2 className="text-base font-bold text-foreground">{group.name}</h2><div className="desktop-feature-grid">{group.ids.map((id, index) => {
        const option = arranged.find((item) => item.n === id);
        return option ? <Button key={id} variant="ghost" className="desktop-feature-card relative h-auto min-w-0 flex-col gap-2 whitespace-normal rounded-lg border border-border bg-card px-3 py-4 shadow-card" onClick={() => navigate(option.route)}><span className="absolute left-2 top-2 text-[10px] font-bold text-muted-foreground">{groups.slice(0, groupIndex).reduce((sum, g) => sum + g.ids.length, 0) + index + 1}</span><HomeFeatureIcon id={id} /><span className="text-xs font-bold leading-relaxed text-foreground">{option.label.replace(/^[^A-Za-z\u0980-\u09FF]+/, "")}</span></Button> : null;
      })}</div></section>)}
      <HomeAdCarousel onOpen={(route) => navigate(route)} />
    </main>
  </div>;
}