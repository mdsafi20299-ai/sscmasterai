import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const GOAL = "ssc_study_goal_min";
const DONE = "ssc_study_done";

/** Daily study countdown shown under the home header. Goal set in minutes. */
const StudyTimer = () => {
  const { user } = useAuth();
  const today = new Date().toDateString();
  const [goal, setGoal] = useState(() => Number(localStorage.getItem(GOAL) || 0));
  const [done, setDone] = useState(() => {
    const d = JSON.parse(localStorage.getItem(DONE) || "{}");
    return d.day === today ? d.sec : 0;
  });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const startRequest = user ? supabase.rpc("start_study_coin_timer") : Promise.resolve(null);
    const id = setInterval(() => setDone((s: number) => {
      const n = s + 1;
      localStorage.setItem(DONE, JSON.stringify({ day: today, sec: n }));
      return n;
    }), 1000);
    const heartbeat = user ? setInterval(() => {
      void supabase.rpc("record_study_coin_heartbeat").then(({ data, error }) => {
        if (!error && typeof data === "number" && data > 0) window.dispatchEvent(new Event("ssc-coins"));
      });
    }, 60_000) : null;
    return () => {
      clearInterval(id);
      if (heartbeat !== null) clearInterval(heartbeat);
      if (user) void startRequest.then(async (result) => {
        if (!result || result.error) return;
        const { data, error } = await supabase.rpc("pause_study_coin_timer");
        if (!error && typeof data === "number" && data > 0) window.dispatchEvent(new Event("ssc-coins"));
      });
    };
  }, [running, today, user?.id]);

  if (!goal) {
    return (
      <div className="flex items-center gap-2 bg-primary-foreground/15 rounded-xl px-3 py-2 text-primary-foreground text-xs">
        <span>⏱️ দৈনিক পড়ার সময়:</span>
        {[30, 60, 120, 180].map((m) => (
          <button key={m} onClick={() => { localStorage.setItem(GOAL, String(m)); setGoal(m); }} className="px-2 py-0.5 rounded-md bg-primary-foreground/20 font-bold">{m}m</button>
        ))}
      </div>
    );
  }
  const left = Math.max(0, goal * 60 - done);
  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div className="flex items-center gap-2 bg-primary-foreground/15 rounded-xl px-3 py-2 text-primary-foreground text-xs">
      <span>⏱️ বাকি</span>
      <span className="font-black tabular-nums text-sm">{fmt(left)}</span>
      <div className="flex-1 h-1.5 rounded-full bg-primary-foreground/20 overflow-hidden">
        <div className="h-full bg-primary-foreground" style={{ width: `${Math.min(100, (done / (goal * 60)) * 100)}%` }} />
      </div>
      <button onClick={() => setRunning(!running)} className="px-2 py-0.5 rounded-md bg-primary-foreground/25 font-bold">{running ? "⏸" : "▶"}</button>
      <button onClick={() => { localStorage.removeItem(GOAL); setGoal(0); setRunning(false); }} className="opacity-70">✕</button>
    </div>
  );
};
export default StudyTimer;
