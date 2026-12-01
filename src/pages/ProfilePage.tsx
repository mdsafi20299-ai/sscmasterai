import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, Star, LogOut, Crown, ChevronRight, Calendar,
  History, Heart, Bookmark, MessageSquare, Moon, Globe, Bell,
  KeyRound, Link2, Phone, HelpCircle, FileText, Shield,
  BarChart3, Target, Brain, Edit2, CheckCircle2, Headphones, Camera, Save, ShieldCheck,
  BadgeCheck, Users, Sparkles, Search
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import AppLayout from "@/components/AppLayout";
import HomeMenuDrawer from "@/components/HomeMenuDrawer";
import ProfileDialogs, { type ProfileDialogKind } from "@/components/ProfileDialogs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useLang, LANGUAGES, type Lang } from "@/contexts/LanguageContext";
import { DEFAULT_PROFILE_PREFERENCES, parseProfilePreferences, type ProfileJson, type ProfilePreferences } from "@/lib/profilePreferences";
import { useTrial } from "@/contexts/TrialContext";
import { fetchNotifications, unreadCount } from "@/lib/notifications";
import FancyToggle from "@/components/FancyToggle";
import appLogo from "@/assets/app-logo.png";
import avatarPlaceholder from "@/assets/avatar-placeholder.png";
import { BANGLADESH_DIVISIONS, DISTRICTS_BY_DIVISION } from "@/lib/studentRanking";
import { fetchMasterCoinSummary } from "@/lib/masterCoins";
// wallpaper picker moved to /profile/ui-change

type AiMode = "fast" | "smart" | "advanced";
type AnswerStyle = "short" | "detailed" | "board";
type FontSize = "mini" | "sm" | "md" | "lg";

const PROFILE_SHORTCUTS = [
  { label: "Master Coin", icon: Sparkles, route: "/coins" },
  { label: "All-in-One AI", icon: Brain, route: "/chat?mode=omni-assistant" },
  { label: "All Chat", icon: MessageSquare, route: "/chat-history" },
  { label: "Premium", icon: Crown, route: "/subscription" },
] as const;

const PROFILE_FEATURES = [
  { label: "AI Chat", route: "/chat", icon: MessageSquare },
  { label: "All AI & Study Tools", route: "/features", icon: Search },
  { label: "Question Solver", route: "/solve-question", icon: BookOpen },
  { label: "Skills Hub", route: "/skills-hub", icon: Sparkles },
  { label: "Word Mining", route: "/word-mining", icon: BookOpen },
  { label: "Theme Studio", route: "/theme-studio", icon: Camera },
  { label: "Home Song & Media", route: "/music", icon: Headphones },
  { label: "3D Learning Lab", route: "/learning-lab", icon: Brain },
  { label: "Chat History", route: "/chat-history", icon: History },
  { label: "Master Coin", route: "/coins", icon: Sparkles },
  { label: "Ranking", route: "/ranking", icon: Star },
  { label: "Books & Resources", route: "/all-books", icon: BookOpen },
  { label: "Practice Exams", route: "/exam", icon: Target },
  { label: "Notes", route: "/notes", icon: FileText },
  { label: "Image Creator", route: "/image-create", icon: Camera },
  { label: "Reels", route: "/reels", icon: MessageSquare },
  { label: "Language Learning", route: "/language-learning", icon: Globe },
  { label: "Freelancing", route: "/freelancing", icon: Sparkles },
  { label: "Trading", route: "/trading", icon: BarChart3 },
  { label: "Coding", route: "/coder", icon: Brain },
  { label: "Notifications", route: "/notifications", icon: Bell },
] as const;

const ProfilePage = () => {
  const { user, isGuest, signOut } = useAuth();
  const { isPremium: premiumAccess, premiumExpiresAt } = useTrial();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { lang, setLang, t } = useLang();
  const [featureQuery, setFeatureQuery] = useState("");
  const visibleProfileFeatures = PROFILE_FEATURES.filter((feature) =>
    feature.label.toLowerCase().includes(featureQuery.trim().toLowerCase()),
  );
  const [subscription, setSubscription] = useState<any>(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("ssc-dark-mode");
    if (saved) return saved === "1";
    return document.documentElement.classList.contains("dark");
  });
  const [aiMode, setAiMode] = useState<AiMode>(() => (localStorage.getItem("ssc-ai-mode") as AiMode) || "smart");
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>(() => (localStorage.getItem("ssc-answer-style") as AnswerStyle) || "detailed");
  const [fontSize, setFontSize] = useState<FontSize>(() => (localStorage.getItem("ssc-font-size") as FontSize) || "md");
  const [notif, setNotif] = useState(() => localStorage.getItem("ssc-notif") !== "0");
  const [sound, setSound] = useState(() => localStorage.getItem("ssc-sound") !== "0");
  const [studyGoal, setStudyGoal] = useState(() => parseInt(localStorage.getItem("ssc-goal") || "60"));
  const [appLock, setAppLock] = useState(() => localStorage.getItem("ssc-applock") === "1");
  const [offlineMode, setOfflineMode] = useState(() => localStorage.getItem("ssc-offline") === "1");
  const [themeStudio, setThemeStudio] = useState<ProfileJson | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profileBatch, setProfileBatch] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileAge, setProfileAge] = useState<number | null>(null);
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [coinBalance, setCoinBalance] = useState(0);
  const [rankingPublic, setRankingPublic] = useState(false);
  const [publicNickname, setPublicNickname] = useState("");
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [assistantName, setAssistantName] = useState(DEFAULT_PROFILE_PREFERENCES.assistantName);
  const [aiMemoryEnabled, setAiMemoryEnabled] = useState(false);
  const [aiMemory, setAiMemory] = useState("");
  const [savingRanking, setSavingRanking] = useState(false);
  const [dialog, setDialog] = useState<ProfileDialogKind>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBatch, setEditBatch] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAvatar, setEditAvatar] = useState<string | null>(null);
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const open = (k: ProfileDialogKind) => { if (k) navigate(`/profile/${k}`); };

  useEffect(() => {
    if (!user) {
      setProfileUserId(null);
      setProfileName("");
      setProfileBatch("");
      setProfilePhone("");
      setProfileAge(null);
      setProfileAvatar(null);
      setRankingPublic(false);
      setPublicNickname("");
      setDivision("");
      setDistrict("");
      setAssistantName(DEFAULT_PROFILE_PREFERENCES.assistantName);
      setAiMemoryEnabled(false);
      setAiMemory("");
      setCoinBalance(0);
      setThemeStudio(null);
      return;
    }

    let active = true;
    setProfileUserId(null);
    setProfileName("");
    setProfileBatch("");
    setProfilePhone("");
    setProfileAvatar(null);

    supabase
      .from("profiles")
      .select("full_name, ssc_batch, phone, age, avatar_url, preferences, ranking_public, public_nickname, division, district")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        setProfileName(data.full_name ?? "");
        setProfileBatch(data.ssc_batch ?? "");
        setProfilePhone(data.phone ?? "");
        setProfileAge(data.age ?? null);
        setProfileAvatar(data.avatar_url);
        setRankingPublic(data.ranking_public);
        setPublicNickname(data.public_nickname ?? "");
        setDivision(data.division ?? "");
        setDistrict(data.district ?? "");
        const saved = parseProfilePreferences(data.preferences);
        setLang(saved.language);
        setDarkMode(saved.darkMode);
        setAiMode(saved.aiMode);
        setAnswerStyle(saved.answerStyle);
        setFontSize(saved.fontSize);
        setNotif(saved.notifications);
        setSound(saved.sound);
        setStudyGoal(saved.studyGoal);
        setAppLock(saved.appLock);
        setOfflineMode(saved.offlineMode);
        setThemeStudio(saved.themeStudio);
        setAssistantName(saved.assistantName);
        setAiMemoryEnabled(saved.aiMemoryEnabled);
        setAiMemory(saved.aiMemory);
        setProfileUserId(user.id);
      });

    return () => { active = false; };
  }, [user, setLang]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const refreshCoins = async () => {
      try {
        const summary = await fetchMasterCoinSummary();
        if (active) setCoinBalance(summary.balance);
      } catch {
        if (active) setCoinBalance(0);
      }
    };
    void refreshCoins();
    window.addEventListener("ssc-coins", refreshCoins);
    return () => { active = false; window.removeEventListener("ssc-coins", refreshCoins); };
  }, [user]);

  useEffect(() => {
    if (!user || profileUserId !== user.id) return;
    const preferences: ProfilePreferences = {
      language: lang,
      darkMode,
      aiMode,
      answerStyle,
      fontSize,
      notifications: notif,
      sound,
      studyGoal,
      appLock,
      offlineMode,
      themeStudio,
      assistantName,
      aiMemoryEnabled,
      aiMemory,
    };
    const timer = window.setTimeout(() => {
      void supabase.from("profiles").update({ preferences }).eq("user_id", user.id).then(({ error }) => {
        if (error) toast({ title: "পছন্দ সেভ হয়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [user, profileUserId, lang, darkMode, aiMode, answerStyle, fontSize, notif, sound, studyGoal, appLock, offlineMode, themeStudio, assistantName, aiMemoryEnabled, aiMemory, toast]);

  useEffect(() => { localStorage.setItem("ssc-ai-mode", aiMode); }, [aiMode]);
  useEffect(() => { localStorage.setItem("ssc-answer-style", answerStyle); }, [answerStyle]);
  useEffect(() => {
    localStorage.setItem("ssc-font-size", fontSize);
    const root = document.documentElement;
    root.style.fontSize = fontSize === "mini" ? "12px" : fontSize === "sm" ? "14px" : fontSize === "lg" ? "18px" : "16px";
  }, [fontSize]);
  useEffect(() => { localStorage.setItem("ssc-notif", notif ? "1" : "0"); }, [notif]);
  useEffect(() => { localStorage.setItem("ssc-sound", sound ? "1" : "0"); }, [sound]);
  useEffect(() => { localStorage.setItem("ssc-goal", String(studyGoal)); }, [studyGoal]);
  useEffect(() => { localStorage.setItem("ssc-applock", appLock ? "1" : "0"); }, [appLock]);
  useEffect(() => { localStorage.setItem("ssc-offline", offlineMode ? "1" : "0"); }, [offlineMode]);
  const [unread, setUnread] = useState(0);
  useEffect(() => { fetchNotifications().then((l) => setUnread(unreadCount(l))).catch(() => setUnread(0)); }, []);

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    localStorage.setItem("ssc-dark-mode", darkMode ? "1" : "0");
  }, [darkMode]);

  useEffect(() => {
    if (user) {
      supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gte("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(({ data }) => setSubscription(data));
    }
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  // dark mode toggled directly via FancyToggle → setDarkMode

  const openEdit = () => {
    setEditName(profileName || user?.user_metadata?.full_name || "");
    setEditBatch(profileBatch);
    setEditPhone(profilePhone);
    setEditAvatar(profileAvatar || user?.user_metadata?.avatar_url || null);
    setEditOpen(true);
  };

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) {
      toast({ title: "ফাইল বড়", description: "৮MB এর কম ছবি দাও", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRawImage(reader.result as string);
      setZoom(1);
    };
    reader.readAsDataURL(f);
  };

  const applyCrop = (): Promise<string> =>
    new Promise((resolve, reject) => {
      if (!rawImage) return reject("no image");
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        const minSide = Math.min(img.width, img.height);
        const sw = minSide / zoom;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sw) / 2;
        ctx.drawImage(img, sx, sy, sw, sw, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = reject;
      img.src = rawImage;
    });

  const confirmCrop = async () => {
    try {
      const cropped = await applyCrop();
      setEditAvatar(cropped);
      setRawImage(null);
    } catch {
      toast({ title: "ক্রপ ত্রুটি", variant: "destructive" });
    }
  };

  const saveProfile = async () => {
    if (!user || profileUserId !== user.id) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase.from("profiles").update({
        full_name: editName.trim() || null,
        ssc_batch: editBatch.trim() || null,
        phone: editPhone.trim() || null,
        avatar_url: editAvatar,
      }).eq("user_id", user.id);
      if (error) throw error;
      setProfileName(editName.trim());
      setProfileBatch(editBatch.trim());
      setProfilePhone(editPhone.trim());
      setProfileAvatar(editAvatar);
      setEditOpen(false);
      toast({ title: "✅ প্রোফাইল আপডেট হয়েছে" });
    } catch {
      toast({ title: "ত্রুটি", description: "প্রোফাইল সেভ হয়নি। আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setSavingProfile(false);
    }
  };

  const saveRankingProfile = async () => {
    if (!user || profileUserId !== user.id) return;
    if (rankingPublic && publicNickname.trim().length < 2) {
      toast({ title: "Leaderboard-এর জন্য ২–৪০ অক্ষরের নাম লিখো" });
      return;
    }
    setSavingRanking(true);
    const { error } = await supabase.from("profiles").update({
      ranking_public: rankingPublic,
      public_nickname: publicNickname.trim() || null,
      division: division || null,
      district: district || null,
    }).eq("user_id", user.id);
    if (error) toast({ title: "Ranking profile সংরক্ষণ হয়নি", variant: "destructive" });
    else toast({ title: rankingPublic ? "Leaderboard profile প্রকাশিত" : "Leaderboard profile private রাখা হয়েছে" });
    setSavingRanking(false);
  };

  const displayName = profileUserId === user?.id
    ? profileName || user?.email?.split("@")[0] || "SSC শিক্ষার্থী"
    : user?.user_metadata?.full_name || user?.email?.split("@")[0] || "SSC শিক্ষার্থী";
  const userIdShort = (user?.id || "GUEST-MODE").slice(0, 8).toUpperCase();
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "—";
  const avatarUrl = profileUserId === user?.id ? profileAvatar : user?.user_metadata?.avatar_url;
  const email = user?.email || (isGuest ? "Guest Mode" : "");
  const isPremium = premiumAccess || Boolean(subscription && new Date(subscription.expires_at) > new Date());
  const activeExpiry = premiumExpiresAt ?? subscription?.expires_at ?? null;
  const daysLeft = isPremium && activeExpiry ? Math.ceil((new Date(activeExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;

  const anim = (delay = 0) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay } });

  const MenuItem = ({ icon: Icon, label, onClick, iconColor = "text-primary", rightContent, gradient }: any) => (
    <div
      onClick={onClick}
      className="w-full flex items-center justify-between p-3.5 rounded-xl hover:bg-muted/50 active:scale-[0.98] transition-all cursor-pointer"
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-card border border-border/40 ${
            gradient || "bg-gradient-to-br from-primary/15 via-primary/10 to-transparent"
          }`}
        >
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
      {rightContent || <ChevronRight className="w-4 h-4 text-muted-foreground" />}
    </div>
  );

  return (
    <AppLayout>
      {/* Compact Top Bar: menu · profile logo · notification */}
      <div className="header-dark px-4 pt-4 pb-3 rounded-b-2xl">
        <div className="flex items-center justify-between relative z-10">
          <HomeMenuDrawer />
          <div className="flex items-center gap-2">
            {avatarUrl ? (
              <img src={avatarUrl} alt="profile" className="w-9 h-9 rounded-xl shadow-lg object-cover" />
            ) : (
              <img src={appLogo} alt="SSC Master AI" className="w-9 h-9 rounded-xl shadow-lg" />
            )}
            <span className="text-sm font-bold text-primary-foreground">SSC Master AI</span>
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
        </div>
      </div>

      {/* Name Plate — big glossy neomorphism card */}
      <div className="px-3 -mt-1 pt-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2rem] neo-plate p-5"
        >
          {/* glossy light blobs */}
          <div className="absolute -top-14 -left-10 w-44 h-44 rounded-full bg-white/80 blur-2xl pointer-events-none dark:bg-white/5" />
          <div className="absolute -bottom-16 -right-8 w-56 h-56 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
          <div className="absolute top-1/4 -right-12 w-44 h-44 rounded-full bg-sky-300/40 blur-2xl pointer-events-none dark:bg-sky-500/10" />

          <div className="relative z-10">
            {/* top row: avatar · name · edit */}
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="relative shrink-0 neo-avatar rounded-full w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="avatar" className="w-[86%] h-[86%] rounded-full object-cover" />
                ) : (
                  <img src={avatarPlaceholder} alt="profile placeholder" className="w-[92%] h-[92%] rounded-full object-cover" />
                )}
              </div>

              <div className="min-w-0 flex-1 pt-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-2xl font-extrabold text-foreground truncate">{displayName}</h2>
                  <BadgeCheck className="w-5 h-5 sm:w-6 sm:h-6 text-primary shrink-0" />
                </div>
                <p className="mt-0.5 text-xs sm:text-base font-bold text-muted-foreground truncate">
                  User ID · {userIdShort}
                </p>
                <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground truncate">
                  SSC Batch {profileBatch || "—"} · {profilePhone || "ফোন যোগ করা হয়নি"}
                </p>
                {profileAge !== null && <p className="mt-1 text-[10px] text-muted-foreground">বয়স · {profileAge}</p>}
                <p className="mt-1 max-w-full truncate text-[10px] text-muted-foreground" title={email}>Email · {email}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{user?.email_confirmed_at ? "Email verified" : isGuest ? "Guest account" : "Email confirmation pending"}</p>
                <span className="mt-2 inline-flex items-center gap-2 neo-pill rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold text-primary">
                  <Users className="w-4 h-4" /> Student
                </span>
              </div>

              <button
                onClick={openEdit}
                disabled={!user || profileUserId !== user.id}
                aria-label="Edit Profile"
                className="neo-pill shrink-0 rounded-full px-2.5 py-2 min-[420px]:px-4 min-[420px]:py-2.5 flex items-center gap-1.5 text-primary text-xs sm:text-sm font-bold active:scale-95 transition-transform disabled:opacity-50"
              >
                <Edit2 className="w-4 h-4" />
                <span className="hidden min-[420px]:inline">Edit Profile</span>
              </button>
            </div>

            {/* script motto */}
            <p className="mt-2 -mb-1 text-right pr-3 rotate-[-6deg] font-serif italic text-base sm:text-xl font-bold text-primary/70 pointer-events-none select-none">
              Learn Practice Succeed
            </p>

            {/* bottom pills: joined · plan */}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="neo-pill rounded-2xl px-3 py-3 flex items-center gap-2.5 min-w-0">
                <div className="shrink-0 w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-muted-foreground">Joined</p>
                  <p className="text-xs sm:text-sm font-bold text-foreground truncate">{joinedDate}</p>
                </div>
              </div>
              <button
                onClick={() => navigate("/subscription")}
                className="neo-pill rounded-2xl px-3 py-3 flex items-center gap-2.5 text-left active:scale-[0.98] transition-transform min-w-0"
              >
                <div className="shrink-0 w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Crown className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-foreground truncate">{isPremium ? `Premium • ${daysLeft}d` : "Free Plan"}</p>
                  <p className="text-[10px] font-semibold text-muted-foreground truncate">{isPremium ? "প্ল্যান চালু আছে" : "Upgrade for more"}</p>
                </div>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <section className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-2 px-3 pt-3 sm:grid-cols-4" aria-label="Profile shortcuts">
        {PROFILE_SHORTCUTS.map((item, index) => (
          <Button key={item.label} type="button" variant="outline" onClick={() => navigate(item.route)} className="h-auto min-h-[76px] flex-col gap-1.5 rounded-md px-2 py-3 text-center">
            <item.icon className="h-5 w-5 text-primary" />
            <span className="whitespace-normal text-xs font-bold leading-tight">{index === 0 ? `${item.label} · ${coinBalance.toLocaleString("bn-BD")}` : item.label}</span>
          </Button>
        ))}
      </section>

      <section className="mx-auto w-full max-w-6xl space-y-3 px-5 pt-5" aria-label="Search all features">
        <div>
          <h2 className="text-base font-bold text-foreground">Feature Control Center</h2>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={featureQuery} onChange={(event) => setFeatureQuery(event.target.value)} placeholder="Search features" aria-label="Search features" className="pl-9" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {visibleProfileFeatures.map((feature) => (
            <Button key={feature.label} type="button" variant="outline" onClick={() => navigate(feature.route)} className="h-auto min-h-12 justify-start gap-2 whitespace-normal rounded-md px-3 py-2 text-left">
              <feature.icon className="h-4 w-4 shrink-0 text-primary" />
              <span className="text-xs font-semibold leading-tight">{feature.label}</span>
            </Button>
          ))}
          {visibleProfileFeatures.length === 0 && <p className="col-span-full py-4 text-center text-sm text-muted-foreground">No matching features.</p>}
        </div>
      </section>

      <div className="px-5 mt-3 space-y-3 pb-6">
        <nav className="flex gap-2 overflow-x-auto border-b border-border pb-3" aria-label="Profile sections">
          <Button type="button" size="sm" variant="secondary" className="shrink-0">Overview</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/profile/skills")}>My Skills</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/profile/projects")}>My Projects</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/coins")}>Master Coins</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/profile/achievements")}>Achievements</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/ranking")}>Ranking</Button>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/profile/activity")}>Activity History</Button>
        </nav>

        {/* ===== Chat History ===== */}
        <motion.button
          {...anim(0)}
          onClick={() => navigate("/chat-history")}
          className="w-full bg-card rounded-2xl p-4 shadow-elevated border border-border flex items-center gap-3 text-left active:scale-[0.99] transition-transform"
        >
          <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shrink-0 shadow-card">
            <img src={appLogo} alt="" className="w-8 h-8 object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-extrabold text-foreground">💬 Chat History</p>
            <p className="text-[11px] text-muted-foreground">সব চ্যাট · Saved Chats · Export</p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </motion.button>

        {/* ===== Premium status audit / debug ===== */}
        <motion.button
          {...anim(0)}
          onClick={() => navigate("/profile/premium-debug")}
          className="w-full bg-card rounded-2xl p-4 shadow-card border border-border flex items-center gap-3 text-left active:scale-[0.99] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">🛡️ Premium Status Audit</p>
            <p className="text-[11px] text-muted-foreground">প্ল্যান, মেয়াদ, রিস্টোর ও ডিবাগ লগ</p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </motion.button>

        {/* ===== AI Model selector ===== */}
        <motion.button
          {...anim(0)}
          onClick={() => navigate("/profile/ai-models")}
          className="w-full bg-card rounded-2xl p-4 shadow-card border border-border flex items-center gap-3 text-left active:scale-[0.99] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 flex items-center justify-center shrink-0 text-lg">
            🤖
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">AI Model</p>
            <p className="text-[11px] text-muted-foreground">Prova 2.2 / 3.7 / 5.6 • Hena 5.7 / 6.9 / 8.9</p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
        </motion.button>

        {/* Stats Section */}

        <motion.div {...anim(0)} className="bg-card rounded-2xl p-5 shadow-card">
          <h2 className="text-xs font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" /> আমার পরিসংখ্যান
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "প্রশ্ন সমাধান", value: "0", icon: BookOpen },
              { label: "পরীক্ষা", value: "0", icon: Star },
              { label: "গড় স্কোর", value: "0%", icon: Target },
              { label: "সময়", value: "0h", icon: History },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center bg-muted/50 rounded-xl p-2.5">
                <item.icon className="w-4 h-4 text-primary mb-1" />
                <span className="text-base font-bold text-foreground">{item.value}</span>
                <span className="text-[8px] text-muted-foreground text-center leading-tight mt-0.5">{item.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* My Activity */}
        <motion.div {...anim(0.05)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> আমার কার্যকলাপ
          </h2>
          <MenuItem icon={History} label="পরীক্ষার ইতিহাস" onClick={() => open("history")} iconColor="text-blue-500" gradient="bg-gradient-to-br from-blue-500/20 via-cyan-500/10 to-transparent" />
          <MenuItem icon={Heart} label="ফেভারিট প্রশ্ন" onClick={() => open("favorites")} iconColor="text-rose-500" gradient="bg-gradient-to-br from-rose-500/20 via-pink-500/10 to-transparent" />
          <MenuItem icon={Bookmark} label="সেভ করা প্রশ্ন" onClick={() => open("saved")} iconColor="text-amber-500" gradient="bg-gradient-to-br from-amber-400/20 via-yellow-400/10 to-transparent" />
          <MenuItem icon={MessageSquare} label="AI চ্যাট" onClick={() => navigate("/chat")} iconColor="text-emerald-500" gradient="bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-transparent" />
          <MenuItem icon={Brain} label="🧠 ভুল ও অধ্যায় ট্র্যাকার" onClick={() => navigate("/tracker")} iconColor="text-purple-500" gradient="bg-gradient-to-br from-purple-500/20 via-fuchsia-500/10 to-transparent" />
          <MenuItem icon={FileText} label="📝 আমার নোট" onClick={() => navigate("/notes")} iconColor="text-cyan-500" gradient="bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-transparent" />
        </motion.div>

        {/* Premium Section */}
        <motion.div {...anim(0.1)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" /> প্রিমিয়াম
          </h2>
          <div className="px-5 pb-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{isPremium ? "Premium Plan" : "Free Plan"}</p>
                {isPremium && (
                  <p className="text-xs text-muted-foreground">
                    মেয়াদ: {activeExpiry ? new Date(activeExpiry).toLocaleDateString("bn-BD") : "চলমান"}
                  </p>
                )}
              </div>
              {isPremium && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
            </div>
          </div>
          {!isPremium && (
            <div className="px-5 pb-4">
              <button
                onClick={() => navigate("/subscription")}
                className="w-full py-2.5 rounded-xl text-sm font-semibold gradient-primary text-primary-foreground shadow-elevated active:scale-[0.98] transition-transform"
              >
                💎 Premium — ৳১২২ / ৳৬৫০ / ৳১১৯৯ / ৳১১৯৯৯
              </button>
            </div>
          )}
        </motion.div>

        {/* ===== SETTINGS ===== */}
        <motion.div {...anim(0.15)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            ⚙️ {t("settings")}
          </h2>

          {/* Dark Mode — toggle only; no row click to prevent double-fire */}
          <MenuItem
            icon={Moon}
            label={t("dark_mode")}
            onClick={undefined}
            rightContent={<FancyToggle value={darkMode} onChange={setDarkMode} />}
          />

          {/* UI Change — dedicated screen */}
          <MenuItem
            icon={Camera}
            label="🎨 UI Change (Wallpaper & Theme)"
            onClick={() => navigate("/profile/ui-change")}
            iconColor="text-fuchsia-500"
            gradient="bg-gradient-to-br from-fuchsia-500/20 via-pink-500/10 to-transparent"
          />


          {/* Language */}
          <div className="px-5 py-3 border-t border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">{t("language")}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => { setLang(l.code); toast({ title: `✅ ${l.name}` }); }}
                  className={`py-2 px-1 rounded-xl text-[11px] font-bold transition-all leading-tight ${
                    lang === l.code ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
                  }`}>
                  {l.flag} {l.name}
                </button>
              ))}
            </div>
          </div>


          {/* AI Mode */}
          <div className="space-y-3 border-t border-border/40 px-5 py-3">
            <div className="space-y-1.5">
              <label htmlFor="assistant-display-name" className="text-sm font-medium text-foreground">AI-এর প্রদর্শিত নাম</label>
              <Input id="assistant-display-name" value={assistantName} onChange={(event) => setAssistantName(event.target.value)} maxLength={40} placeholder="SSC Master AI" />
              <p className="text-[10px] leading-relaxed text-muted-foreground">এটি শুধু অ্যাপে দেখা নাম; AI মডেল বা প্রদানকারী বদলায় না।</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-sm font-medium text-foreground">AI ব্যক্তিগত নোট</p><p className="text-[10px] text-muted-foreground">চালু করলে নোটটি AI-র সঙ্গে পাঠানো হবে</p></div>
              <FancyToggle value={aiMemoryEnabled} onChange={setAiMemoryEnabled} />
            </div>
            <Textarea value={aiMemory} onChange={(event) => setAiMemory(event.target.value)} maxLength={500} rows={3} placeholder="উত্তরের ধরন বা পড়াশোনার পছন্দ লিখো" aria-label="AI-এর জন্য ব্যক্তিগত নোট" />
            <p className="text-[10px] leading-relaxed text-muted-foreground">নোটটি তোমার private profile-এ থাকে। বন্ধ করলে আগের chat history মুছে যায় না; নোট মুছতে নিচের বোতাম চাপো।</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setAiMemory("")} disabled={!aiMemory}>ব্যক্তিগত নোট মুছো</Button>
          </div>

          {/* AI Mode */}
          <div className="px-5 py-3 border-t border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="w-4 h-4 text-purple-500" />
              <span className="text-sm font-medium text-foreground">AI মোড</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["fast", "smart", "advanced"] as AiMode[]).map((m) => (
                <button key={m} onClick={() => setAiMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold ${
                    aiMode === m ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
                  }`}>
                  {m === "fast" ? "⚡ Fast" : m === "smart" ? "🧠 Smart" : "🚀 Advanced"}
                </button>
              ))}
            </div>
          </div>

          {/* Answer Style */}
          <div className="px-5 py-3 border-t border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-foreground">উত্তরের ধরন</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["short", "detailed", "board"] as AnswerStyle[]).map((s) => (
                <button key={s} onClick={() => setAnswerStyle(s)}
                  className={`py-2 rounded-xl text-[11px] font-bold ${
                    answerStyle === s ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
                  }`}>
                  {s === "short" ? "Short" : s === "detailed" ? "Detailed" : "Board"}
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div className="px-5 py-3 border-t border-border/40">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-medium text-foreground">ফন্ট সাইজ</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(["mini", "sm", "md", "lg"] as FontSize[]).map((s) => (
                <button key={s} onClick={() => setFontSize(s)}
                  className={`py-2 rounded-xl font-bold ${
                    fontSize === s ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
                  } ${s === "mini" ? "text-[9px]" : s === "sm" ? "text-[10px]" : s === "lg" ? "text-sm" : "text-xs"}`}>
                  {s === "mini" ? "Mini" : s === "sm" ? "Small" : s === "md" ? "Medium" : "Large"}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Study Goal */}
          <div className="px-5 py-3 border-t border-border/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium text-foreground">দৈনিক স্টাডি লক্ষ্য</span>
              </div>
              <span className="text-xs font-bold text-primary">{studyGoal} মিনিট</span>
            </div>
            <input type="range" min={15} max={240} step={15} value={studyGoal}
              onChange={(e) => setStudyGoal(parseInt(e.target.value))}
              className="w-full accent-primary" />
          </div>

          {/* Notification + Sound + Lock + Offline toggles */}
          {[
            { icon: Bell, label: "নোটিফিকেশন", val: notif, set: setNotif, color: "text-red-500" },
            { icon: Headphones, label: "সাউন্ড", val: sound, set: setSound, color: "text-emerald-500" },
            { icon: Shield, label: "App Lock (PIN/Face)", val: appLock, set: setAppLock, color: "text-amber-500" },
            { icon: BookOpen, label: "Offline মোড", val: offlineMode, set: setOfflineMode, color: "text-indigo-500" },
          ].map((row) => (
            <div key={row.label} className="px-5 py-3 border-t border-border/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <row.icon className={`w-4 h-4 ${row.color}`} />
                <span className="text-sm font-medium text-foreground">{row.label}</span>
              </div>
              <FancyToggle value={row.val} onChange={row.set} />
            </div>
          ))}

          <MenuItem icon={Bell} label="বিস্তারিত নোটিফিকেশন" onClick={() => open("notif")} />
        </motion.div>

        {/* Account */}
        <motion.div {...anim(0.2)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            🔐 অ্যাকাউন্ট
          </h2>
          <MenuItem icon={KeyRound} label="পাসওয়ার্ড পরিবর্তন" onClick={() => open("password")} />
          <MenuItem
            icon={Link2}
            label="লিঙ্কড অ্যাকাউন্ট"
            rightContent={<span className="text-xs text-muted-foreground">Google</span>}
          />
          <MenuItem icon={LogOut} label="লগআউট" onClick={handleLogout} iconColor="text-destructive" />
        </motion.div>

        {/* Support & Info */}
        <motion.div {...anim(0.25)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            🧾 সাহায্য ও তথ্য
          </h2>
          <MenuItem icon={Headphones} label="Admin Support চ্যাট" onClick={() => navigate("/admin-chat")} iconColor="text-indigo-500" />
          <MenuItem icon={Phone} label="যোগাযোগ" onClick={() => open("contact")} />
          <MenuItem icon={HelpCircle} label="সাহায্য ও FAQ" onClick={() => open("faq")} />
          <MenuItem icon={Shield} label="প্রাইভেসি পলিসি" onClick={() => open("privacy")} />
          <MenuItem icon={FileText} label="শর্তাবলী" onClick={() => open("terms")} />
        </motion.div>

        {/* Smart Features */}
        <motion.div {...anim(0.3)} className="bg-card rounded-2xl shadow-card overflow-hidden">
          <h2 className="text-xs font-semibold text-muted-foreground px-5 pt-4 pb-2 flex items-center gap-1.5">
            🧠 স্মার্ট ফিচার
          </h2>
          <MenuItem icon={BarChart3} label="প্রগ্রেস চার্ট" onClick={() => open("progress")} iconColor="text-blue-500" />
          <MenuItem icon={Target} label="লক্ষ্য নির্ধারণ" onClick={() => open("goal")} iconColor="text-amber-500" />
          <MenuItem icon={Brain} label="AI সুপারিশ" onClick={() => open("ai-rec")} iconColor="text-purple-500" />
        </motion.div>

        <section className="space-y-3 border-y border-border py-4" aria-label="Bangladesh ranking profile">
          <div><h2 className="text-sm font-bold text-foreground">Student Ranking profile</h2><p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">শুধু প্রকাশ্য নাম ও জেলা leaderboard-এ দেখাবে; ফোন, email, batch এবং preferences গোপন থাকবে।</p></div>
          <label className="flex items-center gap-2 text-xs font-medium text-foreground"><input type="checkbox" checked={rankingPublic} onChange={(event) => setRankingPublic(event.target.checked)} disabled={!user || profileUserId !== user.id} />বাংলাদেশ leaderboard-এ অংশ নাও</label>
          {rankingPublic && <div className="grid gap-2 sm:grid-cols-2">
            <Input value={publicNickname} onChange={(event) => setPublicNickname(event.target.value)} maxLength={40} placeholder="Leaderboard-এ দেখানোর নাম" aria-label="Public student name" />
            <select aria-label="নিজের বিভাগ" value={division} onChange={(event) => { setDivision(event.target.value); setDistrict(""); }} className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"><option value="">বিভাগ বেছে নাও</option>{BANGLADESH_DIVISIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            <select aria-label="নিজের জেলা" value={district} onChange={(event) => setDistrict(event.target.value)} className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"><option value="">জেলা বেছে নাও</option>{(division ? DISTRICTS_BY_DIVISION[division as keyof typeof DISTRICTS_BY_DIVISION] ?? [] : [...new Set(Object.values(DISTRICTS_BY_DIVISION).flat())].sort()).map((item) => <option key={item} value={item}>{item}</option>)}</select>
          </div>}
          <Button type="button" size="sm" variant="outline" onClick={() => void saveRankingProfile()} disabled={!user || profileUserId !== user.id || savingRanking}>{savingRanking ? "সংরক্ষণ হচ্ছে…" : "Ranking profile সংরক্ষণ"}</Button>
        </section>

        <p className="text-center text-[10px] text-muted-foreground pt-2 pb-4">
          ST Infinity AI — SSC Master v1.0
        </p>
      </div>

      <ProfileDialogs kind={dialog} onClose={() => setDialog(null)} />

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>✏️ প্রোফাইল এডিট করো</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {rawImage ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-center text-muted-foreground">
                  ✂️ ক্রপ ও জুম করো
                </p>
                <div className="relative w-48 h-48 mx-auto rounded-full overflow-hidden border-2 border-primary shadow-elevated bg-muted">
                  <img
                    src={rawImage}
                    alt="crop"
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                  />
                </div>
                <div className="px-2">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Zoom: {zoom.toFixed(1)}x
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setRawImage(null)}>
                    বাতিল
                  </Button>
                  <Button className="flex-1 gradient-primary text-primary-foreground" onClick={confirmCrop}>
                    ✓ ক্রপ করো
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    {editAvatar ? (
                      <img src={editAvatar} alt="" className="w-24 h-24 rounded-full object-cover border-2 border-border" />
                    ) : (
                      <div className="w-24 h-24 rounded-full overflow-hidden flex items-center justify-center">
                        <img src={avatarPlaceholder} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="absolute bottom-0 right-0 w-8 h-8 rounded-full gradient-primary flex items-center justify-center shadow-lg"
                    >
                      <Camera className="w-4 h-4 text-primary-foreground" />
                    </button>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onPickFile}
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="text-xs text-primary font-semibold"
                  >
                    📷 গ্যালারি থেকে ছবি বাছাই করো
                  </button>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">নাম পরিবর্তন</label>
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="তোমার পুরো নাম"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">SSC Batch</label>
                  <Input value={editBatch} onChange={(e) => setEditBatch(e.target.value)} placeholder="যেমন 2027" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">ফোন নম্বর</label>
                  <Input type="tel" autoComplete="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="ফোন নম্বর" />
                </div>
                <Button
                  onClick={saveProfile}
                  disabled={savingProfile || !user || profileUserId !== user.id}
                  className="w-full gradient-primary text-primary-foreground"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {savingProfile ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করো"}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default ProfilePage;
