import { supabase } from "@/integrations/supabase/client";

const SEEN = "ssc_notif_seen_at";
export type Notif = { id: string; title: string; body: string | null; created_at: string };

export async function fetchNotifications(): Promise<Notif[]> {
  const { data, error } = await supabase.from("notifications").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) return [];
  return data as Notif[];
}

export const unreadCount = (list: Notif[]) => {
  const seen = Number(localStorage.getItem(SEEN) || 0);
  return list.filter((n) => new Date(n.created_at).getTime() > seen).length;
};
export const getUnreadNotifications = (list: Notif[]) => {
  const seen = Number(localStorage.getItem(SEEN) || 0);
  return list.filter((notification) => new Date(notification.created_at).getTime() > seen);
};
export const markAllSeen = () => localStorage.setItem(SEEN, String(Date.now()));
