import { NavLink } from "react-router-dom";
import { BookOpen, Crown, Film, Home, ListChecks, MessageSquare, Mic, Trophy, UserRound, Award, Bookmark, Gamepad2, Music2, Menu } from "lucide-react";
import appLogo from "@/assets/app-logo.png";

const GROUPS = [
  { title: "পড়াশোনা", items: [
    { label: "হোম", to: "/", icon: Home }, { label: "সব বই", to: "/all-books", icon: BookOpen },
    { label: "পরীক্ষা ও প্রশ্ন", to: "/exam", icon: ListChecks }, { label: "Student Ranking", to: "/ranking", icon: Trophy },
    { label: "Fun & Game", to: "/fun-games", icon: Gamepad2 }, { label: "Song Player", to: "/music", icon: Music2 },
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
export default function DesktopSideNav({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={`desktop-side-nav fixed inset-y-0 left-0 z-40 hidden ${collapsed ? "w-[76px]" : "w-[232px]"} flex-col gap-5 overflow-y-auto border-r border-border bg-card/90 px-3 py-5 backdrop-blur-xl transition-[width] duration-200 lg:flex`} aria-label="ডেস্কটপ মেনু">
      <div className="flex items-center justify-between gap-2 px-1">
        <NavLink to="/" className="flex min-w-0 items-center gap-2">
        <img src={appLogo} alt="" className="h-9 w-9 rounded-xl object-cover" />
        <span className={`text-sm font-black text-foreground ${collapsed ? "sr-only" : ""}`}>SSC Master AI</span>
        </NavLink>
        <button type="button" onClick={onToggle} aria-label={collapsed ? "সাইড মেনু বড় করো" : "সাইড মেনু ছোট করো"} aria-expanded={!collapsed} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-foreground hover:bg-muted"><Menu className="h-5 w-5" /></button>
      </div>
      {GROUPS.map((group) => (
        <nav key={group.title} aria-label={group.title} className="space-y-1">
          <p className={`px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground ${collapsed ? "sr-only" : ""}`}>{group.title}</p>
          {group.items.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}
              title={label} className={({ isActive }) => `flex items-center ${collapsed ? "justify-center px-2" : "gap-2.5 px-3"} rounded-xl py-2 text-sm font-semibold transition-colors ${isActive && !to.includes("?") ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}>
              <Icon className="h-4 w-4 shrink-0" />{!collapsed && label}
            </NavLink>
          ))}
        </nav>
      ))}
    </aside>
  );
}
