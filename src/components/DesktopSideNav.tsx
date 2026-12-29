import { NavLink } from "react-router-dom";
import {
  BookOpen, Crown, Film, Home, ListChecks, MessageSquare, Mic, Trophy, UserRound,
  Award, Bookmark, Gamepad2, Music2, Menu, FileText, Library, ClipboardList,
  GraduationCap, Languages, Brain, Bell, Coins, Palette, Users, Image, Code2,
  Sparkles, Target, Settings, Plug, Video, PenLine, History, Lightbulb,
} from "lucide-react";
import appLogo from "@/assets/app-logo.png";

const GROUPS = [
  { title: "মূল নেভিগেশন", items: [
    { label: "হোম", to: "/", icon: Home },
    { label: "Student Ranking", to: "/ranking", icon: Trophy },
    { label: "AI All Chat", to: "/chat", icon: MessageSquare },
    { label: "Voice Chat", to: "/chat?mode=ask&action=voice", icon: Mic },
    { label: "Premium", to: "/subscription", icon: Crown },
    { label: "Profile", to: "/profile", icon: UserRound },
  ] },
  { title: "পড়াশোনা", items: [
    { label: "Question Bank", to: "/questions", icon: BookOpen },
    { label: "Exam & Model Test", to: "/exam", icon: ListChecks },
    { label: "Admin Model Tests", to: "/model-tests", icon: ClipboardList },
    { label: "All Books", to: "/all-books", icon: Library },
    { label: "Guide Library", to: "/all-books", icon: BookOpen },
    { label: "Test Paper", to: "/test-paper", icon: FileText },
    { label: "PDF Reader", to: "/pdf-reader", icon: FileText },
    { label: "3D Learning Lab", to: "/learning-lab/curriculum", icon: GraduationCap },
    { label: "Word Mining", to: "/word-mining", icon: Languages },
    { label: "Grammar Rules", to: "/language-learning", icon: PenLine },
    { label: "Study Notes", to: "/notes", icon: Bookmark },
    { label: "Mistake Tracker", to: "/tracker", icon: Target },
    { label: "Certificate", to: "/certificates", icon: Award },
  ] },
  { title: "AI & Tools", items: [
    { label: "AI Question Solver", to: "/solve-question", icon: Brain },
    { label: "AI Models", to: "/profile/ai-models", icon: Sparkles },
    { label: "AI Collection", to: "/profile/ai-collection", icon: Bookmark },
    { label: "AI Image Create", to: "/image-create", icon: Image },
    { label: "AI Coder", to: "/coder", icon: Code2 },
    { label: "Prompt Generator", to: "/generate", icon: Lightbulb },
    { label: "MCP & Plugins", to: "/mcp-plugins", icon: Plug },
    { label: "Theme Studio", to: "/theme-studio", icon: Palette },
    { label: "Notifications", to: "/notifications", icon: Bell },
    { label: "Chat History", to: "/chat-history", icon: History },
    { label: "Master Coins", to: "/coins", icon: Coins },
  ] },
  { title: "দক্ষতা ও কমিউনিটি", items: [
    { label: "Future Skills Hub", to: "/skills-hub", icon: Lightbulb },
    { label: "Freelancing", to: "/freelancing", icon: Code2 },
    { label: "Trading Education", to: "/trading", icon: Target },
    { label: "Dropshipping", to: "/dropshipping", icon: Sparkles },
    { label: "Community", to: "/community", icon: Users },
    { label: "SSC Reels", to: "/ssc-reels", icon: Film },
    { label: "Study Video Library", to: "/reels", icon: Video },
    { label: "Fun & Game", to: "/fun-games", icon: Gamepad2 },
    { label: "Song Player", to: "/music", icon: Music2 },
    { label: "Founder", to: "/founder", icon: UserRound },
  ] },
];

export default function DesktopSideNav({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={`desktop-side-nav fixed inset-y-0 left-0 z-40 hidden ${collapsed ? "w-[76px]" : "w-[232px]"} flex-col gap-5 overflow-y-auto border-r border-border bg-card/90 px-3 py-5 backdrop-blur-xl transition-[width] duration-200 lg:flex`} aria-label="ডেস্কটপ মেনু">
      <div className="flex items-center justify-between gap-2 px-1">
        <NavLink to="/" className="flex min-w-0 items-center gap-2">
          <img src={appLogo} alt="" className="h-9 w-9 rounded-xl object-cover" />
          <span className={`text-sm font-black text-foreground ${collapsed ? "sr-only" : ""}`}>SSC Master AI</span>
        </NavLink>
        <button type="button" onClick={onToggle} aria-label={collapsed ? "সাইড মেনু বড় করো" : "সাইড মেনু ছোট করো"} aria-expanded={!collapsed} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Menu className="h-5 w-5" /></button>
      </div>
      {GROUPS.map((group) => (
        <nav key={group.title} aria-label={group.title} className="space-y-1">
          <p className={`px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground ${collapsed ? "sr-only" : ""}`}>{group.title}</p>
          {group.items.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}
              title={collapsed ? label : undefined}
              aria-label={label}
              className={({ isActive }) => `flex min-h-10 items-center ${collapsed ? "justify-center px-2" : "gap-2.5 px-3"} rounded-xl py-2 text-sm font-semibold transition-colors ${isActive && !to.includes("?") ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}>
              <Icon className="h-4 w-4 shrink-0" />{!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
      ))}
    </aside>
  );
}
