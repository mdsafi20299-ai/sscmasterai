import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { LANGUAGES, useLang } from "@/contexts/LanguageContext";
import { WALLPAPERS, getWallpaper, applyWallpaper } from "@/lib/wallpaper";
import {
  HistoryView, SavedListView, ProgressView, GoalView, AIRecView,
  PasswordView, NotifView, ContactView, FaqView, PrivacyView, TermsView,
} from "@/components/ProfileDialogs";

const TITLES: Record<string, string> = {
  history: "📊 পরীক্ষার ইতিহাস",
  favorites: "❤️ ফেভারিট প্রশ্ন",
  saved: "🔖 সেভ করা প্রশ্ন",
  progress: "📈 প্রগ্রেস চার্ট",
  goal: "🎯 লক্ষ্য নির্ধারণ",
  "ai-rec": "🧠 AI সুপারিশ",
  password: "🔐 পাসওয়ার্ড পরিবর্তন",
  notif: "🔔 নোটিফিকেশন সেটিংস",
  contact: "📞 যোগাযোগ",
  faq: "❓ সাহায্য ও FAQ",
  privacy: "🛡️ প্রাইভেসি পলিসি",
  terms: "📄 শর্তাবলী",
  "ui-change": "🎨 UI Change",
  language: "🌐 Language",
  about: "About SSC Master AI",
};

const VIEW_TITLES: Record<string, Record<string, string>> = {
  privacy: { chat: "Chat Privacy", files: "File Privacy", data: "Data Controls", sessions: "Active Sessions", login: "Login Security", permissions: "Permission Settings", account: "Account Security", policy: "Privacy Policy" },
  faq: { help: "Help Center", "how-to": "How to Use", "ai-guide": "AI Guide", troubleshooting: "Troubleshooting" },
  contact: { report: "Report a Problem", feedback: "Send Feedback", support: "Contact Support" },
  about: { version: "Version", "whats-new": "What’s New", credits: "Credits" },
};

const LanguageView = () => {
  const { lang, setLang } = useLang();
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Choose the language used across supported app labels.</p>
      {LANGUAGES.map((language) => (
        <Button key={language.code} variant={lang === language.code ? "default" : "outline"} onClick={() => setLang(language.code)} className="w-full justify-between">
          <span>{language.flag} {language.name}</span>
          {lang === language.code && <Check className="w-4 h-4" />}
        </Button>
      ))}
    </div>
  );
};

const PrivacyContextPanel = ({ view, onNavigate }: { view: string; onNavigate: (path: string) => void }) => {
  if (view === "privacy" || view === "policy" || !view) return <PrivacyView />;
  const details: Record<string, { text: string; path?: string; label?: string }> = {
    chat: { text: "Normal chats can be saved to your private account history. Temporary and Incognito chats are not automatically saved to normal history.", path: "/chat-history", label: "Open Chat History" },
    files: { text: "Submitted attachments and saved AI images are kept in private account-scoped storage and opened with temporary links. Review generated images in Image Store.", path: "/image-store", label: "Open Image Store" },
    data: { text: "Profile fields and normal chat history are stored under your private account; some preferences and local notes remain in this browser.", path: "/privacy-policy", label: "Privacy Policy" },
    sessions: { text: "An active-session management screen is not connected, so this page cannot list or revoke other sessions." },
    login: { text: "Email-based password recovery is available. Device-level login security controls are managed by your browser and account provider.", path: "/forgot-password", label: "Open Password Recovery" },
    permissions: { text: "Camera and microphone access is controlled by the browser or device settings. This app does not override those permissions." },
    account: { text: "Account profile information is private to the signed-in account. Use Profile to review the saved details.", path: "/profile", label: "Open Profile" },
  };
  const detail = details[view];
  if (!detail) return <PrivacyView />;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-foreground">{detail.text}</p>
      {detail.label && detail.path && <Button variant="outline" onClick={() => onNavigate(detail.path)} className="w-full">{detail.label}</Button>}
    </div>
  );
};

const AboutPanel = ({ view, onNavigate }: { view: string; onNavigate: (path: string) => void }) => {
  const content = view === "version"
    ? "This build does not publish a version string."
    : view === "whats-new"
      ? "Release notes are not published in the app yet."
      : view === "credits"
        ? "Model profiles and current model descriptions are listed on the AI Models page."
        : "SSC Master AI brings study chat, notes, exams, language learning, and coding tools into one application.";
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-foreground">{content}</p>
      {(view === "credits" || !view) && <Button variant="outline" onClick={() => onNavigate("/profile/ai-models?view=information")} className="w-full">View AI model information</Button>}
      {!view && <Button onClick={() => onNavigate("/features")} className="w-full">Open Features</Button>}
      {!view && <Button variant="outline" onClick={() => onNavigate("/founder")} className="w-full">Meet Our Founder · Safi Shekh</Button>}
    </div>
  );
};

const UIChangeView = ({ toast }: { toast: any }) => {
  const [, force] = useState(0);
  const current = getWallpaper();
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">চারটি color plate-এর একটি বাছো — পুরো অ্যাপে সঙ্গে সঙ্গে প্রয়োগ হবে।</p>
      <div className="grid grid-cols-2 gap-3">
        {WALLPAPERS.slice(0, 4).map((wp) => {
          const active = current === wp.id;
          return (
            <button
              key={wp.id}
              onClick={() => { applyWallpaper(wp.id); force(x => x + 1); toast({ title: `🎨 ${wp.label} applied` }); }}
              className={`h-24 rounded-2xl border-2 relative overflow-hidden active:scale-95 transition-all ${
                active ? "border-primary shadow-elevated ring-2 ring-primary/40" : "border-border"
              }`}
              style={{ background: wp.css || "hsl(var(--muted))" }}
            >
              <span className="absolute inset-x-0 bottom-0 text-[11px] font-bold text-primary-foreground bg-foreground/60 py-1">
                {wp.label}{active ? " ✓" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ProfileSectionPage = () => {
  const { section = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const view = searchParams.get("view") || "";

  const render = () => {
    switch (section) {
      case "history": return <HistoryView />;
      case "favorites": return <SavedListView type="fav" />;
      case "saved": return <SavedListView type="saved" />;
      case "progress": return <ProgressView />;
      case "goal": return <GoalView toast={toast} />;
      case "ai-rec": return <AIRecView />;
      case "password": return <PasswordView toast={toast} email={user?.email || ""} />;
      case "notif": return <NotifView />;
      case "contact": return <ContactView purpose={view || "support"} />;
      case "faq": return <FaqView topic={view || "help"} />;
      case "privacy": return <PrivacyContextPanel view={view || "privacy"} onNavigate={navigate} />;
      case "terms": return <TermsView />;
      case "ui-change": return <UIChangeView toast={toast} />;
      case "language": return <LanguageView />;
      case "about": return <AboutPanel view={view} onNavigate={navigate} />;
      default: return <p className="text-sm text-muted-foreground text-center py-8">পেজ পাওয়া যায়নি</p>;
    }
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-8 rounded-b-3xl">
        <button onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">{VIEW_TITLES[section]?.[view] || TITLES[section] || "প্রোফাইল"}</h1>
      </div>
      <div className="px-4 -mt-4 pb-8">
        <div className="bg-card rounded-2xl shadow-card p-4 border border-border">
          {render()}
        </div>
      </div>
    </AppLayout>
  );
};

export default ProfileSectionPage;
