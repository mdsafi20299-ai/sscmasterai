import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Award, Bell, BookOpen, Home, ListChecks, History, MessageSquare, Mic, Image, Code, Menu, X, User, Search, ChevronLeft, Box, GraduationCap, Video, Megaphone, Link as LinkIcon, Gamepad2, Wand2, TrendingUp, AlertTriangle, Languages, Briefcase, Globe, Palette, Trophy, Layers, ListTree, CalendarDays, Landmark, FileQuestion, RefreshCw, Flame, Music2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { chooseStudyGoal, STUDY_TIMER_MINUTES } from "@/lib/studyTimer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import StudyTimer from "@/components/StudyTimer";
import HomeAdCarousel from "@/components/HomeAdCarousel";
import appLogo from "@/assets/ssc-master-ai-logo.svg";
import banner from "@/assets/study-banner.png.asset.json";
import { HomeFeatureIcon } from "@/components/HomeFeatureIcon";
import { GRAMMAR_RULES_PATH } from "@/data/grammarCurriculum";
import { isGuideClass } from "@/lib/guideCatalog";

type Feature = { n: number; label: string; route: string; icon: string; category: string; description: string };
const STUDY_NAV = [
  { label: "হোম", path: "/", icon: Home }, { label: "সব বই", path: "/all-books", icon: BookOpen },
  { label: "প্রশ্ন ব্যাংক", path: "/questions", icon: ListChecks }, { label: "মডেল টেস্ট", path: "/exam", icon: ListChecks },
  { label: "ডেইলি কুইজ", path: "/exam?mode=daily", icon: ListChecks }, { label: "পরীক্ষার ইতিহাস", path: "/profile/exams", icon: History },
];
const AI_NAV = [
  { label: "Ask AI", path: "/chat?mode=ask", icon: MessageSquare }, { label: "Voice Chat", path: "/chat?mode=ask&action=voice", icon: Mic },
  { label: "AI Image Create", path: "/image-create", icon: Image }, { label: "AI Coder", path: "/coder", icon: Code },
  { label: "AI Fun & Game", path: "/fun-games", icon: Gamepad2 }, { label: "Do Anything AI", path: "/chat?mode=do-anything", icon: Wand2 },
  { label: "Performance", path: "/profile", icon: TrendingUp }, { label: "Mistake Tracker", path: "/tracker", icon: AlertTriangle },
];
const EXTRA_NAV = [
  { label: "Languages Learning", path: "/skills-hub?skill=Languages%20Learning", icon: Languages },
  { label: "Freelancing কোর্স", path: "/skills-hub?skill=Freelancing", icon: Briefcase },
  { label: "Web & Apps Development", path: "/skills-hub?skill=Web%20%26%20Apps%20Development", icon: Globe },
  { label: "Graphics Design কোর্স", path: "/skills-hub?skill=Graphic%20Design", icon: Palette },
  { label: "Student Ranking", path: "/ranking", icon: Trophy },
  { label: "Certificate", path: "/certificates", icon: Award },
  { label: "Grammar Rules", path: GRAMMAR_RULES_PATH, icon: BookOpen },
  { label: "3D Learning Lab", path: "/learning-lab", icon: Box },
  { label: "AI Skills", path: "/skills-hub", icon: GraduationCap },
  { label: "Vibe Coding", path: "/skills/vibe-coding-mastery", icon: Code },
  { label: "Video Editing", path: "/skills/video-editing", icon: Video },
  { label: "Affiliate Marketing", path: "/skills/affiliate-marketing-professional-mastery", icon: LinkIcon },
  { label: "Online Marketing", path: "/skills/complete-online-marketing-mastery", icon: Megaphone },
  { label: "Song Player", path: "/music", icon: Music2 },
];
/** Reference desktop order: 12 main features, then 6 AI tools; every other feature stays below. */
const MAIN_ORDER = [0, 1, 22, 3, 4, 5, 6, 6.1, 6.2, 8, 9, 7];
const AI_ORDER = [10, 11, 12, 13, 14, 15];
const CERTIFICATE_ORDER = [34, 35];
const isCurrent = (path: string, pathname: string, search: string) => `${pathname}${search}` === path || (!path.includes("?") && pathname === path);
export default function DesktopHome({ options }: { options: Feature[] }) {
  const { user } = useAuth();
  const { books, studentClass, educationType, educationTypeChosen } = useSchoolLibrary();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const resolve = (option: Feature): Feature => ({ ...option,
    ...(option.n === 2 ? { label: "নোটস লিখে", route: "/notes" } : {}),
    ...(option.n === 3 ? { label: "SSC সাজেশন প্রশ্ন", route: "/questions?filter=suggestion" } : {}),
    ...(option.n === 22 ? { label: "মডেল প্র্যাকটিস" } : {}),
    ...(option.n === 8 ? { label: "Freelancing কোর্স" } : {}),
    ...(option.n === 7 ? { label: "Graphics Design কোর্স" } : {}),
    ...(option.n === 13 ? { label: `All Books${studentClass ? ` (${books.length})` : ""}` } : {}),
    ...(option.n === 6.2 && isGuideClass(studentClass) ? { label: "গাইড / Made Easy", description: "Panjeree, Made Easy, Lecture ও Anupam গাইড" } : {}),
  });
  const arranged = options.map(resolve);
  const groups = [
    { name: "মূল বিষয়সমূহ", ids: MAIN_ORDER }, { name: "AI টুলস", ids: AI_ORDER }, { name: "Certificate", ids: CERTIFICATE_ORDER },
    { name: "আরও সুবিধা", ids: arranged.filter((item) => ![...MAIN_ORDER, ...CERTIFICATE_ORDER, ...AI_ORDER].includes(item.n)).map((item) => item.n) },
  ];
  const subjects = [...new Set(books.map((book) => book.title))].sort((a, b) => a.localeCompare(b, "bn"));
  const pill = "desktop-filter-pill h-10 gap-2 rounded-full px-5 text-sm font-bold";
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
      {[{ title: "পড়াশোনা", items: STUDY_NAV }, { title: "AI টুলস", items: AI_NAV }, { title: "অতিরিক্ত সুবিধা", items: EXTRA_NAV }].map((group) => <section key={group.title} className="mb-7 space-y-1"><h2 className={`mb-3 px-3 text-xs font-bold text-muted-foreground ${collapsed ? "sr-only" : ""}`}>{group.title}</h2>{group.items.map((item) => <Button key={item.path} variant="ghost" title={item.label} onClick={() => navigate(item.path)} aria-current={isCurrent(item.path, location.pathname, location.search) ? "page" : undefined} className={`w-full justify-start gap-3 ${isCurrent(item.path, location.pathname, location.search) ? "bg-primary/15 text-primary" : "text-foreground"}`}><item.icon className="h-4 w-4 shrink-0" /><span className={collapsed ? "sr-only" : ""}>{item.label}</span></Button>)}</section>)}
      <Button variant="ghost" size="icon" aria-label="সাইডবার ভাঁজ করো" onClick={() => setCollapsed(!collapsed)}><ChevronLeft className={collapsed ? "rotate-180" : ""} /></Button>
    </aside>
    <main className="desktop-home-main min-w-0 space-y-6 px-6 py-6 pb-32">
      <section className="desktop-exam-hero relative overflow-hidden rounded-xl p-6">
        <img src={banner.url} alt="" aria-hidden="true" className="desktop-exam-hero-art absolute inset-y-0 right-0 h-full w-1/3 object-cover" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><GraduationCap className="h-6 w-6" />{studentClass && !educationTypeChosen ? `Class ${studentClass} · School/Madrasa বেছে নাও` : studentClass && studentClass < 9 ? `Class ${studentClass} পাঠ প্রস্তুতি` : educationType === "madrasa" ? "Dakhil Exam-এর প্রস্তুতি" : "SSC Exam-এর প্রস্তুতি"}{user?.user_metadata?.full_name ? `, ${user.user_metadata.full_name}!` : "!"}</h2>
          <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="যেকোনো প্রশ্ন খুঁজো" placeholder="যেকোনো প্রশ্ন খুঁজো…" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") goSearch(); }} className="h-12 rounded-full bg-card pl-11 text-foreground" /></div>
          <div className="flex flex-wrap items-center gap-3"><span className="flex items-center gap-1.5 text-sm font-semibold"><Flame className="h-4 w-4" />আজ পড়ার সময়:</span>{STUDY_TIMER_MINUTES.map((minutes) => <Button key={minutes} type="button" size="sm" variant="secondary" className="desktop-time-chip rounded-full px-5 font-bold" onClick={() => chooseStudyGoal(minutes)}>{minutes}m</Button>)}</div>
        </div>
      </section>
      <nav aria-label="প্রশ্ন ফিল্টার" className="flex flex-wrap justify-center gap-3">
        <Popover><PopoverTrigger asChild><Button variant="outline" className={pill}><Layers className="h-4 w-4" />বিষয়</Button></PopoverTrigger><PopoverContent className="max-h-80 w-64 overflow-y-auto p-2">{subjects.length ? subjects.map((title) => <Button key={title} variant="ghost" className="w-full justify-start" onClick={() => navigate(`/questions?subject=${encodeURIComponent(title)}`)}>{title}</Button>) : <p className="p-2 text-sm text-muted-foreground">প্রোফাইলে Class বেছে নিলে বিষয় দেখা যাবে।</p>}</PopoverContent></Popover>
        <Popover><PopoverTrigger asChild><Button variant="outline" className={pill}><ListTree className="h-4 w-4" />অধ্যায়</Button></PopoverTrigger><PopoverContent className="max-h-80 w-64 overflow-y-auto p-2">{books.length ? books.map((book) => <Button key={book.id} variant="ghost" className="w-full justify-start" onClick={() => navigate(`/book-options?bookId=${encodeURIComponent(book.id)}&view=questions`)}>{book.title}</Button>) : <p className="p-2 text-sm text-muted-foreground">প্রোফাইলে Class বেছে নিলে অধ্যায় দেখা যাবে।</p>}</PopoverContent></Popover>
        <Button variant="outline" className={pill} onClick={() => navigate(isGuideClass(studentClass) ? "/test-paper" : "/group-select?next=test-paper")}><CalendarDays className="h-4 w-4" />{isGuideClass(studentClass) ? "গাইড" : "বছর"}</Button>
        <Button variant="outline" className={pill} onClick={() => navigate(isGuideClass(studentClass) ? "/test-paper" : "/group-select?next=test-paper")}><Landmark className="h-4 w-4" />{isGuideClass(studentClass) ? "কোম্পানি" : "বোর্ড"}</Button>
        <Button variant="outline" className={pill} onClick={() => navigate("/exam")}><FileQuestion className="h-4 w-4" />পরীক্ষা</Button>
        <Button variant="outline" className={pill} onClick={() => navigate("/tracker")}><RefreshCw className="h-4 w-4" />রিভিশন</Button>
      </nav>
      {groups.map((group, groupIndex) => <section key={group.name} className="space-y-4"><h2 className="desktop-section-title text-lg font-bold text-foreground">{group.name}</h2><div className="desktop-feature-grid">{group.ids.map((id, index) => {
        const option = arranged.find((item) => item.n === id);
        return option ? <Button key={id} variant="ghost" className="desktop-feature-card relative h-auto min-w-0 flex-col gap-2 whitespace-normal rounded-xl bg-card px-3 py-4 shadow-card" onClick={() => navigate(option.route)}><span className="absolute left-2 top-2 text-[10px] font-bold text-muted-foreground">{groups.slice(0, groupIndex).reduce((sum, g) => sum + g.ids.length, 0) + index + 1}</span><HomeFeatureIcon id={id} /><span className="text-xs font-bold leading-relaxed text-foreground">{option.label.replace(/^[^A-Za-z\u0980-\u09FF]+/, "")}</span></Button> : null;
      })}</div></section>)}
      <HomeAdCarousel onOpen={(route) => navigate(route)} />
    </main>
  </div>;
}