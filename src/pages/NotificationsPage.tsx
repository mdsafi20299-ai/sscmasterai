import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { fetchNotifications, markAllSeen, Notif } from "@/lib/notifications";

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [list, setList] = useState<Notif[] | null>(null);
  useEffect(() => { fetchNotifications().then((l) => { setList(l); markAllSeen(); }); }, []);
  return (
    <AppLayout>
      <div className="header-dark px-4 pt-5 pb-5 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 flex items-center justify-center">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-sm font-black text-primary-foreground">🔔 নোটিফিকেশন</h1>
      </div>
      <div className="px-4 py-4 space-y-2">
        {list === null && <p className="text-center text-xs text-muted-foreground py-8">লোড হচ্ছে...</p>}
        {list?.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">কোনো নোটিফিকেশন নেই।</p>}
        {list?.map((n) => (
          <div key={n.id} className="bg-card rounded-2xl p-3 border border-border flex gap-3 animate-fade-in">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shrink-0"><Bell className="w-4 h-4 text-primary-foreground" /></div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">{n.title}</p>
              {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
              <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
};
export default NotificationsPage;
