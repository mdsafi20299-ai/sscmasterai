import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import BottomNav from "./BottomNav";
import DesktopSideNav from "./DesktopSideNav";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { addAiMemoryEntry, parseAiMemories } from "@/lib/aiMemory";
import type { Json } from "@/integrations/supabase/types";

const PRIVATE_PATHS = new Set(["/chat", "/chat/temporary", "/chat/incognito", "/profile", "/settings", "/admin", "/login", "/register", "/premium", "/billing"]);
const pageLabel = (pathname: string) => {
  const labels: Record<string, string> = {
    "/": "Home dashboard", "/all-books": "All Books", "/exam": "Exam and Questions",
    "/fun-games": "Fun and Games", "/certificates": "Certificates", "/music": "Song Player",
    "/ranking": "Student Ranking", "/guide": "Guide Library", "/test-paper": "Test Paper",
    "/notes": "Study Notes", "/tracker": "Study Tracker",
  };
  return labels[pathname] ?? `Study section ${pathname.split("/").filter(Boolean).slice(0, 2).join(" / ")}`;
};

const AppLayout = ({ children, wide = false, hideNav = false }: { children: ReactNode; wide?: boolean; hideNav?: boolean }) => {
  const { track } = useMusicPlayer();
  const [desktopNavCollapsed, setDesktopNavCollapsed] = useState(() => window.localStorage.getItem("ssc_desktop_nav_collapsed") === "1");
  const toggleDesktopNav = () => setDesktopNavCollapsed((value) => {
    const next = !value;
    window.localStorage.setItem("ssc_desktop_nav_collapsed", next ? "1" : "0");
    return next;
  });
  const { pathname } = useLocation();
  const { user } = useAuth();
  const lastTracked = useRef("");
  // Activity memory is opt-in and stores only visited learning-section labels, never private-chat or account URLs.
  useEffect(() => {
    if (!user?.id || PRIVATE_PATHS.has(pathname) || pathname.startsWith("/chat/") || lastTracked.current === pathname) return;
    lastTracked.current = pathname;
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle();
        if (!active || error || !data) return;
        const preferences = typeof data.preferences === "object" && data.preferences !== null && !Array.isArray(data.preferences)
          ? data.preferences as Record<string, unknown> : {};
        if (preferences.aiMemoryEnabled !== true) return;
        const now = new Date().toISOString();
        const label = pageLabel(pathname);
        const existing = parseAiMemories(preferences.aiMemories);
        const entry = { id: crypto.randomUUID(), category: "activity" as const, content: `Recently visited: ${label}`, createdAt: now, updatedAt: now };
        const aiMemories = addAiMemoryEntry(existing, entry).slice(0, 30);
        await supabase.from("profiles").update({ preferences: { ...preferences, aiMemories } as unknown as Json }).eq("user_id", user.id);
      } catch { /* Activity tracking must never block navigation. */ }
    })();
    return () => { active = false; };
  }, [pathname, user?.id]);

  // Home draws its own desktop sidebar; every other page gets the shared one on large screens.
  const sideNav = !hideNav && pathname !== "/";
  return (
    <div className={`app-shell min-h-screen w-full ${wide ? "max-w-7xl" : "max-w-md md:max-w-5xl xl:max-w-7xl"} mx-auto relative ${sideNav ? `app-has-desktop-nav ${desktopNavCollapsed ? "desktop-nav-collapsed" : ""} lg:max-w-none lg:pr-6` : ""}`}>
      {sideNav && <DesktopSideNav collapsed={desktopNavCollapsed} onToggle={toggleDesktopNav} />}
      <div className={`app-page-content ${track ? "pb-36 lg:pb-44" : "pb-20 lg:pb-28"}`}>{children}</div>
      {!hideNav && <BottomNav />}
    </div>
  );
};

export default AppLayout;
