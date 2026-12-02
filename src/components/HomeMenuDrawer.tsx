import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu, Home, User, BookOpen, FileQuestion, ClipboardCheck, Timer, Bot, Mic,
  Image as ImageIcon, Code2, ShoppingCart, TrendingUp, Palette, Briefcase,
  Globe, Brain, StickyNote, History, BarChart3, Crown, Sparkles, Languages,
  Moon, Sun, Headphones, ShieldCheck, Settings, LogOut, X, Clapperboard, Music2,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useLang } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import appLogo from "@/assets/app-logo.png";
import { useColorMode } from "@/hooks/useColorMode";
import { Button } from "@/components/ui/button";

type Item = { icon: any; label: string; route?: string; action?: () => void; badge?: string };

const HomeMenuDrawer = () => {
  const navigate = useNavigate();
  const { t } = useLang();
  const { user, signOut } = useAuth() as any;
  const [open, setOpen] = useState(false);
  const { isDark, setColorMode } = useColorMode();

  const toggleDark = () => {
    setColorMode(isDark ? "light" : "dark");
  };

  const go = (route: string) => { setOpen(false); navigate(route); };

  const groups: { title: string; items: Item[] }[] = [
    {
      title: t("menu.learn", "পড়াশোনা"),
      items: [
        { icon: Home, label: t("menu.home", "হোম"), route: "/" },
        { icon: BookOpen, label: t("menu.books", "সব বই"), route: "/all-books" },
        { icon: FileQuestion, label: t("menu.qbank", "প্রশ্ন ব্যাংক"), route: "/questions" },
        { icon: ClipboardCheck, label: t("menu.modelTest", "মডেল টেস্ট"), route: "/exam" },
        { icon: Timer, label: t("menu.dailyQuiz", "ডেইলি কুইজ"), route: "/exam?mode=daily" },
        { icon: History, label: t("menu.examHistory", "পরীক্ষার ইতিহাস"), route: "/profile/exam-history" },
      ],
    },
    {
      title: t("menu.ai", "AI টুলস"),
      items: [
        { icon: Bot, label: t("menu.askAi", "Ask AI"), route: "/chat?mode=ask" },
        { icon: Mic, label: t("menu.voice", "Voice Chat"), route: "/chat?mode=ask&action=voice" },
        { icon: ImageIcon, label: t("menu.image", "AI Image Create"), route: "/skills-hub?skill=AI%20Image%20Create" },
        { icon: Code2, label: t("menu.coder", "AI Coder"), route: "/skills-hub?skill=AI%20Coder" },
        { icon: Headphones, label: t("menu.alwaysOn", "Always-On AI"), route: "/profile/always-on-ai" },
      ],
    },
    {
      title: t("menu.skills", "স্কিল ও ইনকাম"),
      items: [
        { icon: Palette, label: t("menu.graphics", "Graphics Design"), route: "/skill?type=graphics" },
        { icon: Globe, label: t("menu.webapp", "Web & App Dev"), route: "/skill?type=webapp" },
        { icon: Briefcase, label: t("menu.freelancing", "Freelancing"), route: "/skill?type=freelancing" },
        { icon: Sparkles, label: t("menu.skillsHub", "Future Skills Hub"), route: "/skills-hub" },
        { icon: Brain, label: t("menu.features", "Feature Universe"), route: "/features" },
        { icon: ShoppingCart, label: t("menu.dropshipping", "Dropshipping"), route: "/skills-hub?skill=Dropshipping" },
        { icon: TrendingUp, label: t("menu.trading", "Trading"), route: "/skills-hub?skill=Trading%20Education" },
      ],
    },
    {
      title: t("menu.personal", "আমার"),
      items: [
        { icon: User, label: t("menu.profile", "প্রোফাইল"), route: "/profile" },
        { icon: Clapperboard, label: "SSC Reels", route: "/ssc-reels" },
        { icon: Music2, label: "SSC Reels & Song", route: "/music" },
        { icon: Clapperboard, label: "Study Video Library", route: "/reels" },
        { icon: StickyNote, label: t("menu.notes", "আমার নোট"), route: "/notes" },
        { icon: Brain, label: t("menu.tracker", "Mistake & Tracker"), route: "/tracker" },
        { icon: BarChart3, label: t("menu.performance", "পারফরম্যান্স"), route: "/profile/performance" },
        { icon: Crown, label: t("menu.premium", "Premium"), route: "/subscription", badge: "PRO" },
      ],
    },
    {
      title: t("menu.settings", "সেটিংস"),
      items: [
        { icon: Sparkles, label: t("menu.uiChange", "UI Change"), route: "/profile/ui-change" },
        { icon: Languages, label: t("menu.language", "ভাষা"), route: "/profile/language" },
        { icon: isDark ? Sun : Moon, label: isDark ? t("menu.light", "লাইট মোড") : t("menu.dark", "ডার্ক মোড"), action: toggleDark },
        { icon: ShieldCheck, label: t("menu.premiumDebug", "Premium Status Audit"), route: "/profile/premium-debug" },
        { icon: Settings, label: t("menu.support", "সাপোর্ট"), route: "/profile/support" },
      ],
    },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label={t("menu.open", "মেনু")}
          className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center"
        >
          <Menu className="w-4 h-4 text-primary-foreground" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[86%] max-w-[340px] p-0 overflow-y-auto">
        <div className="gradient-hero px-4 py-5 flex items-center gap-3">
          <img src={appLogo} alt="" className="w-11 h-11 rounded-xl shadow-lg" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-primary-foreground">SSC Master AI</p>
            <p className="text-[11px] text-primary-foreground/80 truncate">
              {user?.email || t("menu.guest", "গেস্ট মোড")}
            </p>
          </div>
          <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
            <X className="w-4 h-4 text-primary-foreground" />
          </button>
        </div>

        <div className="p-3 space-y-4 pb-8">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground px-1 mb-1.5">{g.title}</p>
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                {g.items.map((it) => (
                  <Button
                    type="button"
                    key={it.label}
                    variant="ghost"
                    onClick={() => {
                      if (it.action) it.action();
                      else if (it.route) go(it.route);
                    }}
                    className="h-auto min-h-11 w-full justify-start gap-3 rounded-none border-b border-border/40 px-3 py-2.5 text-left last:border-0 active:bg-muted"
                  >
                    <span className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                      <it.icon className="w-4 h-4 text-primary-foreground" />
                    </span>
                    <span className="text-xs font-semibold text-foreground flex-1 text-left">{it.label}</span>
                    {it.badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-600">{it.badge}</span>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          ))}

          {user && (
            <button
              onClick={() => { setOpen(false); signOut?.(); }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-destructive/10 text-destructive text-xs font-bold"
            >
              <LogOut className="w-4 h-4" /> {t("menu.logout", "লগ আউট")}
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default HomeMenuDrawer;
