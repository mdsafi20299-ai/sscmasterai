import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { activityScreenForPath } from "@/lib/activityScreens";

/** Notes which learning area a signed-in student opened; the server keeps it only while their AI Memory is on. */
export default function ActivityTracker() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const screen = activityScreenForPath(pathname);
  useEffect(() => {
    if (!user?.id || !screen) return;
    void supabase.rpc("record_screen_visit", { _screen: screen }).then(() => undefined, () => undefined);
  }, [user?.id, screen]);
  return null;
}
