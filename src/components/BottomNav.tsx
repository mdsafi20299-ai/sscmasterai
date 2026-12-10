import { Home, MessageSquare, BookOpen, User, Crown } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const navItems = [
  { path: "/", icon: Home, label: "হোম", desktopLabel: "Home" },
  { path: "/questions", icon: BookOpen, label: "প্রশ্ন", desktopLabel: "Exam & Question" },
  { path: "/chat", icon: MessageSquare, label: "AI চ্যাট", desktopLabel: "AI All Chat" },
  { path: "/subscription", icon: Crown, label: "প্রিমিয়াম", desktopLabel: "Premium" },
  { path: "/profile", icon: User, label: "প্রোফাইল", desktopLabel: "Profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const safeNavigate = (path: string) => {
    if (location.pathname === path) return;
    navigate(path);
  };

  return (
    <nav className="shell-footer desktop-glass-nav fixed bottom-0 left-0 right-0 z-50 border-t border-border">
      <div className="flex justify-around items-center h-16 w-full max-w-7xl mx-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Button
              type="button"
              variant="ghost"
              aria-current={active ? "page" : undefined}
              key={item.path}
              onClick={() => safeNavigate(item.path)}
              className={`glass-nav-item h-auto flex flex-col items-center gap-0.5 px-3 py-1.5 lg:flex-row lg:gap-2 lg:px-6 lg:py-2.5 ${active ? "lg:bg-primary lg:text-primary-foreground" : ""} rounded-xl transition-all duration-200 ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
              <span className="text-[10px] font-medium lg:hidden">{item.label}</span>
              <span className="hidden text-sm font-semibold lg:inline">{item.desktopLabel}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
