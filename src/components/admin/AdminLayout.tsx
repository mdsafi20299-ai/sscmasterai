import { ReactNode } from "react";
import { Home, Bot, User, Users, CreditCard } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const items = [
  { path: "/admin", icon: Home, label: "Home" },
  { path: "/admin/users", icon: Users, label: "Users" },
  { path: "/admin/payments", icon: CreditCard, label: "Payments" },
  { path: "/admin/chat", icon: Bot, label: "AI Chat" },
  { path: "/admin/profile", icon: User, label: "Profile" },
];

const AdminLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative">
      <div className="pb-20">{children}</div>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border">
        <div className="flex justify-around items-center h-16 max-w-md mx-auto">
          {items.map((it) => {
            const active = location.pathname === it.path;
            return (
              <button key={it.path} onClick={() => location.pathname !== it.path && navigate(it.path)}
              className={`flex flex-1 flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl transition-all ${active ? "text-primary" : "text-muted-foreground"}`}>
                <span className={`w-9 h-7 rounded-xl flex items-center justify-center ${active ? "gradient-primary text-primary-foreground" : ""}`}>
                  <it.icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                </span>
                <span className="text-[10px] font-semibold">{it.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default AdminLayout;
