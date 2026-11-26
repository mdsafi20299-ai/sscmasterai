import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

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
      case "contact": return <ContactView />;
      case "faq": return <FaqView />;
      case "privacy": return <PrivacyView />;
      case "terms": return <TermsView />;
      case "ui-change": return <UIChangeView toast={toast} />;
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
        <h1 className="text-lg font-bold text-primary-foreground">{TITLES[section] || "প্রোফাইল"}</h1>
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
