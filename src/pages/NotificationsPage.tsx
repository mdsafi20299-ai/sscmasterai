import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Bell } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { fetchNotifications, getUnreadNotifications, markAllSeen, Notif } from "@/lib/notifications";

const FILTERS = [["all", "All"], ["unread", "Unread"], ["ai", "AI"], ["study", "Study"], ["system", "System"], ["admin", "Admin"]] as const;

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = searchParams.get("filter") || "all";
  const sessionId = searchParams.get("session") || "";
  const [list, setList] = useState<Notif[] | null>(null);

  useEffect(() => {
    let active = true;
    fetchNotifications().then((notifications) => {
      if (!active) return;
      setList(notifications);
      if (filter === "all") markAllSeen();
    });
    return () => { active = false; };
  }, [filter]);

  const supportedFilter = filter === "all" || filter === "unread";
  const shown = list === null ? null : filter === "unread" ? getUnreadNotifications(list) : filter === "all" ? list : [];
  const labels: Record<string, string> = { all: "All notifications", unread: "Unread notifications", ai: "AI updates", study: "Study reminders", system: "System notifications", admin: "Admin notifications" };
  const changeFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("filter", value);
    setSearchParams(next, { replace: true });
  };

  return (
    <AppLayout>
      <div className="header-dark px-4 pt-5 pb-5 rounded-b-3xl flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(sessionId ? `/chat?session=${encodeURIComponent(sessionId)}` : "/chat")} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-sm font-black text-primary-foreground">🔔 {labels[filter] || labels.all}</h1>
      </div>
      <div className="px-4 py-4 space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {FILTERS.map(([key, label]) => (
            <Button key={key} size="sm" variant={filter === key ? "default" : "outline"} onClick={() => changeFilter(key)} className="h-8 shrink-0 text-xs">{label}</Button>
          ))}
        </div>
        {list === null && <p className="text-center text-xs text-muted-foreground py-8">Loading notifications…</p>}
        {!supportedFilter && <p className="border-l-2 border-primary pl-3 py-1 text-sm text-muted-foreground">Notification records do not include categories, so this filter cannot be applied reliably yet.</p>}
        {supportedFilter && shown?.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">No matching notifications.</p>}
        {supportedFilter && shown?.map((notification) => (
          <div key={notification.id} className="bg-card rounded-md p-3 border border-border flex gap-3 animate-fade-in">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center shrink-0"><Bell className="w-4 h-4 text-primary-foreground" /></div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">{notification.title}</p>
              {notification.body && <p className="text-xs text-muted-foreground">{notification.body}</p>}
              <p className="text-[10px] text-muted-foreground mt-1">{new Date(notification.created_at).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
};

export default NotificationsPage;
