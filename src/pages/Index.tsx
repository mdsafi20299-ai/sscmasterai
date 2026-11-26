import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Bell, Search, Edit2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTrial } from "@/contexts/TrialContext";
import AppLayout from "@/components/AppLayout";
import HomeMenuDrawer from "@/components/HomeMenuDrawer";
import StudyTimer from "@/components/StudyTimer";
import appLogo from "@/assets/app-logo.png";
import { HOME_ICONS } from "@/data/homeIcons";
import { useLang } from "@/contexts/LanguageContext";
import { fetchNotifications, unreadCount } from "@/lib/notifications";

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

const OPTIONS = [
  { n: 1, label: "Ask AI", icon: HOME_ICONS.askAi, route: "/chat?mode=ask" },
  { n: 2, label: "✍️ দরখাস্ত লিখ", icon: HOME_ICONS.testPaper, route: "/application-writer" },
  { n: 3, label: "SSC দাগানো বই", icon: HOME_ICONS.markedBook, route: "/group-select?next=marked" },
  { n: 4, label: "Question Bank", icon: HOME_ICONS.questionBank, route: "/questions" },
  { n: 5, label: "Model Test", icon: HOME_ICONS.modelTest, route: "/exam" },
  { n: 6, label: "🌐 Languages Learning", icon: HOME_ICONS.groups, route: "/language-learning" },
  { n: 6.1, label: "Exam & Quiz", icon: HOME_ICONS.examQuiz, route: "/exam?mode=daily" },
  { n: 6.2, label: "Test Paper", icon: HOME_ICONS.testPaper, route: "/group-select?next=test-paper" },
  { n: 7, label: "Graphics Design শেখো", icon: HOME_ICONS.design, route: "/skill?type=graphics" },
  { n: 8, label: "Freelancing শেখো", icon: HOME_ICONS.freelancing, route: "/skill?type=freelancing" },
  { n: 9, label: "Web & Apps Development", icon: HOME_ICONS.webApp, route: "/skill?type=webapp" },
  { n: 10, label: "🎮 Fun & Game AI", icon: HOME_ICONS.funnyGame, route: "/chat?mode=funny-game" },
  { n: 11, label: "🪄 Do-Anything AI", icon: HOME_ICONS.doAnything, route: "/chat?mode=do-anything" },
  { n: 12, label: "Performance", icon: HOME_ICONS.performance, route: "/profile" },
  { n: 13, label: "All Books (25টি)", icon: HOME_ICONS.allBooks, route: "/all-books" },
  { n: 14, label: "🎙️ Voice Chat", icon: HOME_ICONS.askAi, route: "/chat?mode=ask&action=voice" },
  { n: 15, label: "🧠 Mistake & Tracker", icon: HOME_ICONS.tracker, route: "/tracker" },
  { n: 16, label: "📈 Trading শিখো", icon: HOME_ICONS.trading, route: "/trading" },
  { n: 17, label: "🎨 AI Image Create", icon: HOME_ICONS.imageCreate, route: "/image-create" },
  { n: 18, label: "👨‍💻 AI Coder", icon: HOME_ICONS.aiCoder, route: "/coder" },
  { n: 19, label: "🛒 Dropshipping", icon: HOME_ICONS.dropshipping, route: "/dropshipping" },
  { n: 20, label: "🚀 Future Skills Hub", icon: HOME_ICONS.webApp, route: "/skills-hub" },
  { n: 21, label: "🌐 Feature Universe", icon: HOME_ICONS.doAnything, route: "/features" },
  { n: 22, label: "📄 Admin Model Test", icon: HOME_ICONS.modelTest, route: "/model-tests" },
];


const HOME_OPTIONS = [
  { n: 0, label: "🏆 Student Ranking", icon: HOME_ICONS.performance, route: "/ranking" },
  ...OPTIONS,
  { n: 23, label: "📘 LEARN", icon: HOME_ICONS.allBooks, route: "/generate?topic=LEARN" },
  { n: 24, label: "🤖 AI", icon: HOME_ICONS.askAi, route: "/generate?topic=AI" },
  { n: 25, label: "👥 SSC COMMUNITY", icon: HOME_ICONS.groups, route: "/generate?topic=SSC%20COMMUNITY" },
  { n: 26, label: "🎵 SONG & MEDIA", icon: HOME_ICONS.funnyGame, route: "/generate?topic=SONG%20%26%20MEDIA" },
];

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { requireAccess, daysLeft: trialDaysLeft, trialActive, isPremium } = useTrial();
  const { t } = useLang();
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    fetchNotifications().then((list) => setUnread(unreadCount(list))).catch(() => setUnread(0));
  }, []);

  const sscDaysLeft = Math.max(0, Math.ceil((SSC_EXAM_DATE.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const userName = user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "Student";
  const avatarUrl = user?.user_metadata?.avatar_url;

  // Home options never open the Ask chat; chat-style options generate in place.
  const go = (route: string, label?: string) => {
    if (!requireAccess()) return;
    if (route.startsWith("/chat")) navigate(`/generate?topic=${encodeURIComponent(label || "SSC")}`);
    else navigate(route);
  };

  const handleSearch = () => {
    if (search.trim() && requireAccess()) navigate(`/generate?topic=${encodeURIComponent(search)}&search=1`);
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

        {/* 10 MAIN OPTIONS */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
          <h3 className="text-sm font-bold text-foreground mb-3 px-1">⚡ মূল ফিচারসমূহ</h3>
          <div className="grid grid-cols-2 gap-3">
            {HOME_OPTIONS.map((opt, i) => (
              <motion.button
                key={i + 1}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.24 + i * 0.03 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => go(opt.route, opt.label)}
                className="rainbow-border rounded-2xl p-3 flex flex-col items-center text-center active:scale-[0.97] transition-all"
              >
                <div className="absolute top-1.5 left-2 text-[9px] font-bold text-muted-foreground bg-muted/70 rounded-full w-4 h-4 flex items-center justify-center">
                  {i + 1}
                </div>
                <img src={opt.icon} alt={opt.label} loading="lazy" width={72} height={72}
                  className="w-16 h-16 object-contain drop-shadow-md" />
                <p className="text-[11px] font-bold text-foreground mt-1.5 leading-tight">{opt.label}</p>
              </motion.button>
            ))}
          </div>
        </motion.div>

      </div>
    </AppLayout>
  );
};

export default Index;
