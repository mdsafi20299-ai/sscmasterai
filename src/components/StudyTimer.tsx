import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Move, Pause, Play, RotateCcw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { STUDY_TIMER_MINUTES } from "@/lib/studyTimer";

const GOAL = "ssc_study_goal_min";
const DONE = "ssc_study_done";

/** Daily study countdown. Once selected, the control becomes a draggable bubble. */
const StudyTimer = ({ compact = false }: { compact?: boolean }) => {
  const { user } = useAuth();
  const today = new Date().toDateString();
  const [goal, setGoal] = useState(() => Number(localStorage.getItem(GOAL) || 0));
  const [done, setDone] = useState(() => {
    const d = JSON.parse(localStorage.getItem(DONE) || "{}");
    return d.day === today ? d.sec : 0;
  });
  const [running, setRunning] = useState(false);
  const [position, setPosition] = useState(() => ({
    left: Math.max(12, window.innerWidth - 236),
    top: Math.max(72, window.innerHeight - 160),
  }));
  const drag = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);

  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, ...position };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
    setPosition({
      left: Math.max(12, Math.min(window.innerWidth - 236, activeDrag.left + event.clientX - activeDrag.x)),
      top: Math.max(72, Math.min(window.innerHeight - 160, activeDrag.top + event.clientY - activeDrag.y)),
    });
  };
  const stopDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };
  const reset = () => {
    localStorage.removeItem(GOAL);
    setGoal(0);
    setRunning(false);
  };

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
      <div className={`flex max-w-full flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card/90 px-2 py-1.5 text-foreground ${compact ? "justify-end" : ""}`}>
        <span className={`text-[10px] font-semibold ${compact ? "sr-only" : "mr-1"}`}>দৈনিক পড়ার সময়</span>
        {STUDY_TIMER_MINUTES.map((minutes) => (
          <Button key={minutes} type="button" variant="secondary" size="sm" onClick={() => { localStorage.setItem(GOAL, String(minutes)); setGoal(minutes); }} className="h-7 px-2 text-[10px] font-bold">{minutes}m</Button>
        ))}
      </div>
    );
  }
  const left = Math.max(0, goal * 60 - done);
  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return createPortal(
    <div className="fixed z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-lg border border-border bg-popover p-2.5 text-popover-foreground shadow-card" style={{ left: position.left, top: position.top }}>
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="icon" aria-label="টাইমার সরাও" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} className="h-7 w-7 touch-none cursor-grab active:cursor-grabbing">
          <Move className="h-3.5 w-3.5" />
        </Button>
        <span className="min-w-0 flex-1 truncate text-[10px] font-semibold">পড়ার লক্ষ্য · {goal} মিনিট</span>
        <span className="font-bold tabular-nums text-xs">{fmt(left)}</span>
      </div>
      <div className="my-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary" style={{ width: `${Math.min(100, (done / (goal * 60)) * 100)}%` }} />
      </div>
      <div className="flex justify-end gap-1">
        <Button type="button" variant="secondary" size="icon" aria-label={running ? "টাইমার থামাও" : "টাইমার চালাও"} onClick={() => setRunning(!running)} className="h-7 w-7">
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label="সময় আবার নির্বাচন করো" onClick={reset} className="h-7 w-7"><RotateCcw className="h-3.5 w-3.5" /></Button>
      </div>
    </div>,
    document.body,
  );
};
export default StudyTimer;
