import { NavLink } from "react-router-dom";
import { BookOpen, Crown, Film, Home, ListChecks, MessageSquare, Mic, Trophy, UserRound, Award, Bookmark, Gamepad2, Music2 } from "lucide-react";
import appLogo from "@/assets/ssc-master-ai-logo.svg";

const GROUPS = [
  { title: "পড়াশোনা", items: [
    { label: "হোম", to: "/", icon: Home }, { label: "সব বই", to: "/all-books", icon: BookOpen },
    { label: "পরীক্ষা ও প্রশ্ন", to: "/exam", icon: ListChecks }, { label: "Student Ranking", to: "/ranking", icon: Trophy },\n    { label: "Fun & Game", to: "/fun-games", icon: Gamepad2 }, { label: "Song Player", to: "/music", icon: Music2 },
    { label: "Certificate", to: "/certificates", icon: Award },
  ] },
  { title: "AI", items: [
    { label: "AI Chat", to: "/chat", icon: MessageSquare }, { label: "Voice Chat", to: "/chat?mode=ask&action=voice", icon: Mic },
    { label: "AI Collection", to: "/profile/ai-collection", icon: Bookmark },
  ] },
  { title: "অ্যাকাউন্ট", items: [
    { label: "Premium", to: "/subscription", icon: Crown }, { label: "Profile", to: "/profile", icon: UserRound }, { label: "Reels", to: "/ssc-reels", icon: Film },
  ] },
];

/** Left menu for large screens on every page except Home, which has its own desktop layout. */
export default function DesktopSideNav() {
  return (
    <aside className="desktop-side-nav fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col gap-5 overflow-y-auto border-r border-border bg-card/80 px-3 py-5 backdrop-blur-xl lg:flex" aria-label="ডেস্কটপ মেনু">
      <NavLink to="/" className="flex items-center gap-2 px-2">
        <img src={appLogo} alt="" className="h-9 w-9 rounded-xl object-cover" />
        <span className="text-sm font-black text-foreground">SSC Master AI</span>
      </NavLink>
      {GROUPS.map((group) => (
        <nav key={group.title} aria-label={group.title} className="space-y-1">
          <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{group.title}</p>
          {group.items.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}
              className={({ isActive }) => `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${isActive && !to.includes("?") ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}>
              <Icon className="h-4 w-4 shrink-0" />{label}
            </NavLink>
          ))}
        </nav>
      ))}
    </aside>
  );
}
