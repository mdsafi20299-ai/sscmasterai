import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Bell, Edit2, ExternalLink, Search, Trophy, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTrial } from "@/contexts/TrialContext";
import AppLayout from "@/components/AppLayout";
import HomeMenuDrawer from "@/components/HomeMenuDrawer";
import HomeAdCarousel from "@/components/HomeAdCarousel";
import StudyTimer from "@/components/StudyTimer";
import appLogo from "@/assets/app-logo.png";
import { HOME_ICONS } from "@/data/homeIcons";
import { useLang } from "@/contexts/LanguageContext";
import { fetchNotifications, unreadCount } from "@/lib/notifications";
import { fetchStudentRanking, type RankingResult } from "@/lib/studentRanking";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const SSC_EXAM_DATE = new Date("2026-02-15");

const FILTERS = [
  { key: "subject", label: "বিষয়", emoji: "📚", route: "/all-books" },
  { key: "topic", label: "টপিক", emoji: "🧩", route: "/all-books" },
  { key: "year", label: "সাল", emoji: "📅", route: "/questions?filter=year" },
  { key: "board", label: "বোর্ড", emoji: "🏛️", route: "/questions?filter=board" },
  { key: "revision", label: "রিভিশন", emoji: "🔄", route: "/questions?filter=revision" },
  { key: "basic", label: "ব্যাসিক", emoji: "🔤", route: "/questions?filter=basic" },
  { key: "cq", label: "CQ", emoji: "📝", route: "/questions?type=cq" },
  { key: "sq", label: "SQ", emoji: "✏️", route: "/questions?type=sq" },
  { key: "mcq", label: "MCQ", emoji: "✅", route: "/questions?type=mcq" },
];

type HomeCategory = "Education" | "Skill" | "Other";
type HomeOption = {
  n: number;
  label: string;
  icon: string;
  route: string;
  category: HomeCategory;
  description: string;
};

const OPTIONS: HomeOption[] = [
  { n: 1, label: "Ask AI", icon: HOME_ICONS.askAi, route: "/chat?mode=ask", category: "Other", description: "পড়াশোনা ও সাধারণ প্রশ্নে AI সহায়তা" },
  { n: 2, label: "✍️ দরখাস্ত লিখ", icon: HOME_ICONS.testPaper, route: "/application-writer", category: "Education", description: "স্কুলের আবেদন ও দরখাস্ত তৈরি করো" },
  { n: 3, label: "SSC দাগানো বই", icon: HOME_ICONS.markedBook, route: "/group-select?next=marked", category: "Education", description: "গুরুত্বপূর্ণ অংশ চিহ্নিত করে পড়ো" },
  { n: 4, label: "Question Bank", icon: HOME_ICONS.questionBank, route: "/questions", category: "Education", description: "বোর্ড ও বিষয়ভিত্তিক প্রশ্ন অনুশীলন" },
  { n: 5, label: "Model Test", icon: HOME_ICONS.modelTest, route: "/exam", category: "Education", description: "সময় ধরে পরীক্ষার অনুশীলন" },
  { n: 6, label: "🌐 Languages Learning", icon: HOME_ICONS.groups, route: "/skills-hub?skill=Languages%20Learning", category: "Skill", description: "নতুন ভাষা শেখার অনুশীলন" },
  { n: 6.1, label: "Exam & Quiz", icon: HOME_ICONS.examQuiz, route: "/exam?mode=daily", category: "Education", description: "দৈনিক কুইজ ও পরীক্ষা" },
  { n: 6.2, label: "Test Paper", icon: HOME_ICONS.testPaper, route: "/group-select?next=test-paper", category: "Education", description: "পরীক্ষার জন্য প্রশ্নপত্র" },
  { n: 7, label: "Graphics Design শেখো", icon: HOME_ICONS.design, route: "/skills-hub?skill=Graphic%20Design", category: "Skill", description: "গ্রাফিক ডিজাইনের দক্ষতা শিখো" },
  { n: 8, label: "Freelancing শেখো", icon: HOME_ICONS.freelancing, route: "/skills-hub?skill=Freelancing", category: "Skill", description: "ফ্রিল্যান্সিং ও কাজের দক্ষতা" },
  { n: 9, label: "Web & Apps Development", icon: HOME_ICONS.webApp, route: "/skills-hub?skill=Web%20%26%20Apps%20Development", category: "Skill", description: "ওয়েবসাইট ও অ্যাপ তৈরি শেখো" },
  { n: 10, label: "🎮 Fun & Game AI", icon: HOME_ICONS.funnyGame, route: "/chat?mode=funny-game", category: "Other", description: "AI-এর সঙ্গে মজার গেম খেলো" },
  { n: 11, label: "🪄 Do-Anything AI", icon: HOME_ICONS.doAnything, route: "/chat?mode=do-anything", category: "Other", description: "বিভিন্ন কাজে AI সহায়তা নাও" },
  { n: 12, label: "Performance", icon: HOME_ICONS.performance, route: "/profile", category: "Other", description: "নিজের অগ্রগতি ও পারফরম্যান্স দেখো" },
  { n: 13, label: "All Books (25টি)", icon: HOME_ICONS.allBooks, route: "/all-books", category: "Education", description: "সব বিষয়ের বই একসাথে দেখো" },
  { n: 14, label: "🎙️ Voice Chat", icon: HOME_ICONS.askAi, route: "/chat?mode=ask&action=voice", category: "Other", description: "কথা বলে AI-এর সঙ্গে যোগাযোগ করো" },
  { n: 15, label: "🧠 Mistake & Tracker", icon: HOME_ICONS.tracker, route: "/tracker", category: "Education", description: "ভুল ও পড়ার অগ্রগতি ট্র্যাক করো" },
  { n: 16, label: "📈 Trading শিখো", icon: HOME_ICONS.trading, route: "/skills-hub?skill=Trading%20Education", category: "Skill", description: "ট্রেডিংয়ের ভিত্তি ও কৌশল শিখো" },
  { n: 17, label: "🎨 AI Image Create", icon: HOME_ICONS.imageCreate, route: "/skills-hub?skill=AI%20Image%20Create", category: "Skill", description: "AI দিয়ে ছবি তৈরি করো" },
  { n: 18, label: "👨‍💻 AI Coder", icon: HOME_ICONS.aiCoder, route: "/skills-hub?skill=AI%20Coder", category: "Skill", description: "কোড লেখা ও প্রোগ্রামিং শেখো" },
  { n: 19, label: "🛒 Dropshipping", icon: HOME_ICONS.dropshipping, route: "/skills-hub?skill=Dropshipping", category: "Skill", description: "ড্রপশিপিং ব্যবসার ধারণা নাও" },
  { n: 20, label: "🚀 Future Skills Hub", icon: HOME_ICONS.webApp, route: "/skills-hub", category: "Skill", description: "ভবিষ্যতের কাজের দক্ষতা আবিষ্কার করো" },
  { n: 21, label: "🌐 Feature Universe", icon: HOME_ICONS.doAnything, route: "/features", category: "Other", description: "অ্যাপের আরও সুবিধা ও টুল দেখো" },
  { n: 22, label: "📄 Admin Model Test", icon: HOME_ICONS.modelTest, route: "/model-tests", category: "Education", description: "মডেল টেস্টের অতিরিক্ত বিকল্প" },
  { n: 27, label: "AI Question Solver", icon: HOME_ICONS.questionBank, route: "/solve-question", category: "Education", description: "লিখে বা ছবিতে প্রশ্ন দিয়ে ধাপে ধাপে সমাধান নাও" },
  { n: 28, label: "SSC Reels", icon: HOME_ICONS.imageCreate, route: "/ssc-reels", category: "Other", description: "Reels, Stories, Inbox ও Creator Profile" },
  { n: 29, label: "Word Mining", icon: HOME_ICONS.questionBank, route: "/word-mining", category: "Education", description: "Basic, Pro ও Grammar শব্দ শেখো" },
  { n: 30, label: "3D Learning Lab", icon: HOME_ICONS.allBooks, route: "/learning-lab/curriculum", category: "Education", description: "সব বিষয়ের পাঠ ও 3D মডেল দেখো" },
  { n: 31, label: "Theme Studio", icon: HOME_ICONS.imageCreate, route: "/theme-studio", category: "Other", description: "নিজের পছন্দে অ্যাপের রং সাজাও" },
  { n: 32, label: "Song & Media", icon: HOME_ICONS.funnyGame, route: "/music", category: "Other", description: "গায়কভিত্তিক Official YouTube Music Library" },
  { n: 33, label: "Study Video Library", icon: HOME_ICONS.imageCreate, route: "/reels", category: "Other", description: "ব্যক্তিগত শিক্ষামূলক ভিডিও, Playlist ও বিষয়ের মানচিত্র" },
];

const HOME_OPTIONS: HomeOption[] = [
  ...OPTIONS,
  { n: 23, label: "📘 LEARN", icon: HOME_ICONS.allBooks, route: "/generate?topic=LEARN", category: "Education", description: "পড়াশোনার বিষয়বস্তু তৈরি করো" },
  { n: 24, label: "🤖 AI", icon: HOME_ICONS.askAi, route: "/generate?topic=AI", category: "Other", description: "AI সম্পর্কে জানতে ও কাজ করতে সাহায্য" },
  { n: 25, label: "👥 SSC COMMUNITY", icon: HOME_ICONS.groups, route: "/generate?topic=SSC%20COMMUNITY", category: "Education", description: "SSC শিক্ষার্থীদের কমিউনিটি" },
];

const HOME_CATEGORIES: HomeCategory[] = ["Education", "Skill", "Other"];

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { requireAccess, daysLeft: trialDaysLeft, trialActive, isPremium } = useTrial();
  const { t } = useLang();
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState(0);
  const [homeRanking, setHomeRanking] = useState<RankingResult | null>(null);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [studentDisplayName, setStudentDisplayName] = useState("");

  useEffect(() => {
    fetchNotifications().then((list) => setUnread(unreadCount(list))).catch(() => setUnread(0));
  }, []);

  useEffect(() => {
    if (!user) {
      setHomeRanking(null);
      setStudentId(null);
      setStudentDisplayName("");
      setRankingLoading(false);
      return;
    }
    let active = true;
    setRankingLoading(true);
    void supabase.from("profiles").select("full_name,public_student_id").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setStudentId(data?.public_student_id ?? null);
        setStudentDisplayName(data?.full_name?.trim() ?? "");
      });
    void fetchStudentRanking({ period: "all", category: "overall", scope: "national", division: null, district: null, batch: null, offset: 0 })
      .then((ranking) => { if (active) setHomeRanking(ranking); })
      .catch(() => { if (active) setHomeRanking(null); })
      .finally(() => { if (active) setRankingLoading(false); });
    return () => { active = false; };
  }, [user]);

  const sscDaysLeft = Math.max(0, Math.ceil((SSC_EXAM_DATE.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const userName = user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "Student";
  const avatarUrl = user?.user_metadata?.avatar_url;
  const searchQuery = search.trim();
  const matchingOptions = searchQuery
    ? HOME_OPTIONS.filter((option) => `${option.label} ${option.category} ${option.description}`.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase())).slice(0, 5)
    : [];

  // Home options never open the Ask chat; chat-style options generate in place.
  const go = (route: string, label?: string) => {
    if (/^https?:\/\//i.test(route)) {
      window.open(route, "_blank", "noopener,noreferrer");
      return;
    }
    if (!requireAccess()) return;
    if (route.startsWith("/chat")) navigate(`/generate?topic=${encodeURIComponent(label || "SSC")}`);
    else navigate(route);
  };

  const handleSearch = () => {
    if (searchQuery && requireAccess()) navigate(`/generate?topic=${encodeURIComponent(searchQuery)}&search=1`);
  };

  return (
    <AppLayout>
      {/* Header: Logo + Username + Edit */}
      <div className="header-dark px-5 pt-6 pb-16 rounded-b-3xl relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/10 blur-2xl" />

        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <HomeMenuDrawer />
            <img src={appLogo} alt="SSC Master AI" className="w-11 h-11 rounded-xl shadow-lg" />

            <div>
              <h1 className="text-sm font-bold text-primary-foreground leading-tight">SSC Master AI</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                {avatarUrl ? (
                  <img src={avatarUrl} className="w-4 h-4 rounded-full" alt="" />
                ) : null}
                <span className="text-[11px] text-primary-foreground/90 font-medium">👋 {userName}</span>
                <button onClick={() => navigate("/profile")} className="ml-1 px-1.5 py-0.5 rounded-md bg-primary-foreground/15 backdrop-blur flex items-center gap-1 text-[9px] text-primary-foreground font-semibold">
                  <Edit2 className="w-2.5 h-2.5" /> Edit
                </button>
              </div>
            </div>
          </div>
          <button onClick={() => navigate("/notifications")} aria-label="Notifications"
            className="relative w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center">
            <Bell className="w-4 h-4 text-primary-foreground" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="mt-4 relative z-10">
          <p className="text-[11px] text-primary-foreground/85">
            🎯 SSC Exam: <span className="font-semibold">{sscDaysLeft} Days Left</span>
            {!isPremium && trialActive && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-100 text-[10px] font-semibold">
                Free Trial • {trialDaysLeft}d
              </span>
            )}
          </p>
        </motion.div>

        {/* Search */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="mt-3 relative z-10">
          <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-elevated">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder={t("search_ph")}
              className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </motion.div>
      </div>

      <div className="px-5 -mt-10 space-y-5 pb-2 relative z-10">
        {searchQuery && (
          <div className="overflow-hidden rounded-xl border border-border bg-popover shadow-elevated" aria-live="polite" aria-label="সার্চ ফলাফল">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <p className="text-xs font-bold text-foreground">“{searchQuery}” — ফলাফল</p>
              <Button type="button" variant="ghost" size="icon" aria-label="সার্চ মুছো" onClick={() => setSearch("")} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
            {matchingOptions.length > 0 ? matchingOptions.map((option) => (
              <Button
                key={option.label}
                type="button"
                variant="ghost"
                onClick={() => go(option.route, option.label)}
                className="h-auto w-full justify-start gap-3 rounded-none border-b border-border px-3 py-2.5 text-left whitespace-normal"
              >
                <img src={option.icon} alt="" width={38} height={38} className="h-10 w-10 shrink-0 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-foreground">{option.label}</span>
                  <span className="mt-0.5 block text-[10px] font-normal leading-relaxed text-muted-foreground">{option.description}</span>
                  <span className="mt-0.5 block text-[9px] font-medium text-primary">{option.category} · SSC Master AI</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Button>
            )) : (
              <p className="px-3 py-3 text-xs text-muted-foreground">এই নামে কোনো ফিচার মেলেনি—ওয়েবে খুঁজে দেখো।</p>
            )}
            <Button
              asChild
              type="button"
              variant="ghost"
              onClick={(event) => { if (!requireAccess()) event.preventDefault(); }}
              className="h-auto w-full justify-start gap-3 rounded-none border-b border-border px-3 py-2.5 text-left whitespace-normal"
            >
              <a href={`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`} target="_blank" rel="noreferrer noopener">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Search className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-foreground">Google-এ ওয়েব অনুসন্ধান</span>
                  <span className="mt-0.5 block truncate text-[10px] font-normal text-muted-foreground">www.google.com · “{searchQuery}”</span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleSearch}
              className="h-auto w-full justify-start gap-3 rounded-none px-3 py-2.5 text-left whitespace-normal"
            >
              <img src={appLogo} alt="" className="h-10 w-10 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-foreground">SSC Master AI সারাংশ</span>
                <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">বিষয়টি নিয়ে সাজানো AI উত্তর দেখো</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </div>
        )}
        <section className="flex items-center gap-2 border border-border bg-card px-3 py-3" aria-label="My student ranking">
          {avatarUrl ? <img src={avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Trophy className="h-4 w-4" /></span>}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-foreground">{user ? studentDisplayName || userName : "Student Ranking"}</p>
            <p className="truncate text-[9px] text-muted-foreground">{!user ? "নিজের Student ID ও verified rank দেখতে sign in করো" : rankingLoading ? "Verified ranking লোড হচ্ছে…" : `SSC ID ${studentId ?? homeRanking?.myStudentId ?? "তৈরি হচ্ছে"}`}</p>
          </div>
          <div className="shrink-0 text-right"><p className="text-[9px] text-muted-foreground">Bangladesh rank</p><p className="text-sm font-bold text-primary">{homeRanking?.myRank ? `#${homeRanking.myRank.toLocaleString("bn-BD")}` : "—"}</p><p className="text-[8px] text-muted-foreground">{homeRanking ? `${homeRanking.myXp.toLocaleString("bn-BD")} verified XP` : ""}</p></div>
          <Button type="button" size="sm" variant="outline" onClick={() => navigate(user ? "/ranking" : "/auth")} className="shrink-0 px-2 text-[10px]">{user ? "দেখো" : "Sign in"}</Button>
        </section>
        <StudyTimer />
        {/* TOP FILTER CHIPS: Sub / Topic / Year / Board / Revision / Basic / CQ / SQ / MCQ */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="bg-card rounded-2xl p-3 shadow-elevated border border-border">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
            {FILTERS.map((f) => (
              <button key={f.key} onClick={() => go(f.route)}
                className="rainbow-border rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 active:scale-95 transition-all">
                <span className="mr-1">{f.emoji}</span>{f.label}
              </button>
            ))}
          </div>
        </motion.div>

        <div className="space-y-5">
          <h3 className="px-1 text-sm font-bold text-foreground">⚡ মূল ফিচারসমূহ</h3>
          {HOME_CATEGORIES.map((category, sectionIndex) => {
            const options = HOME_OPTIONS.filter((option) => option.category === category);
            return (
              <motion.section
                key={category}
                aria-labelledby={`home-category-${sectionIndex}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + sectionIndex * 0.08 }}
              >
                <div className="home-category-label mb-3 rounded-md border border-primary/30 px-3 py-2">
                  <h4 id={`home-category-${sectionIndex}`} className="text-base font-extrabold text-primary">{category}</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {options.map((option, index) => (
                    <motion.button
                      key={option.n}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.24 + index * 0.018 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => go(option.route, option.label)}
                      className="home-neo-tile relative flex flex-col items-center rounded-xl p-3 text-center transition-all active:scale-[0.97]"
                    >
                      <span className="absolute left-2 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-muted/70 text-[9px] font-bold text-muted-foreground">
                        {index + 1}
                      </span>
                      <img src={option.icon} alt={option.label} loading="lazy" width={72} height={72} className="h-16 w-16 object-contain drop-shadow-md" />
                      <span className="mt-1.5 text-[11px] font-bold leading-tight text-foreground">{option.label}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.section>
            );
          })}
        </div>

        <HomeAdCarousel onOpen={go} />

      </div>
    </AppLayout>
  );
};

export default Index;
