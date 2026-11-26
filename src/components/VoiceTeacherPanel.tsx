import { Mic, MicOff, Volume2, VolumeX, X, Radio, Lightbulb } from "lucide-react";

export type VoiceStatus = "idle" | "listening" | "thinking" | "speaking" | "blocked";

const STATUS_META: Record<VoiceStatus, { label: string; dot: string }> = {
  idle: { label: "প্রস্তুত", dot: "bg-muted-foreground" },
  listening: { label: "শুনছি...", dot: "bg-emerald-500 animate-pulse" },
  thinking: { label: "ভাবছি...", dot: "bg-amber-500 animate-pulse" },
  speaking: { label: "বলছি...", dot: "bg-primary animate-pulse" },
  blocked: { label: "মাইক পারমিশন দরকার", dot: "bg-destructive" },
};

const TIPS = [
  "মাইকের কাছে স্বাভাবিক গতিতে পরিষ্কার করে বলো।",
  "প্রশ্ন ছোট রাখো — “আলোর প্রতিসরণ বোঝাও” এভাবে।",
  "উত্তর চলাকালীন থামাতে 🔇 চাপো, তারপর নতুন প্রশ্ন করো।",
  "Hands-free মোডে উত্তর শেষ হলে নিজে থেকেই আবার শুনবে।",
  "চাইলে বলো “ইংরেজিতে বলো” — ভাষা বদলে দেবে।",
];

type Props = {
  open: boolean;
  status: VoiceStatus;
  transcript: string;
  handsFree: boolean;
  micReady: boolean;
  onClose: () => void;
  onToggleHandsFree: () => void;
  onListen: () => void;
  onStopSpeak: () => void;
  onGrantMic: () => void;
};

const VoiceTeacherPanel = ({
  open, status, transcript, handsFree, micReady,
  onClose, onToggleHandsFree, onListen, onStopSpeak, onGrantMic,
}: Props) => {
  if (!open) return null;
  const meta = STATUS_META[status];

  return (
    <aside className="fixed right-2 top-20 bottom-40 z-40 w-[172px] rounded-2xl border border-border bg-card/95 backdrop-blur shadow-elevated flex flex-col overflow-hidden">
      <div className="gradient-primary px-3 py-2 flex items-center justify-between">
        <span className="text-[11px] font-bold text-primary-foreground">🎙️ Voice Teacher</span>
        <button onClick={onClose} className="w-5 h-5 rounded bg-white/20 flex items-center justify-center">
          <X className="w-3 h-3 text-primary-foreground" />
        </button>
      </div>

      <div className="px-3 py-2 flex items-center gap-1.5 border-b border-border">
        <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
        <span className="text-[10px] font-semibold text-foreground">{meta.label}</span>
      </div>

      {!micReady && (
        <button onClick={onGrantMic}
          className="mx-3 mt-2 py-1.5 rounded-lg bg-primary/15 text-primary text-[10px] font-bold">
          মাইক পারমিশন দাও (একবারই)
        </button>
      )}

      <div className="px-3 py-2 flex-1 overflow-y-auto">
        <p className="text-[9px] font-bold uppercase text-muted-foreground mb-1">Live Transcript</p>
        <p className="text-[10px] leading-snug text-foreground min-h-[36px] whitespace-pre-wrap">
          {transcript || "…কিছু বলো, এখানে দেখাবে"}
        </p>

        <p className="text-[9px] font-bold uppercase text-muted-foreground mt-3 mb-1 flex items-center gap-1">
          <Lightbulb className="w-3 h-3" /> Speaking Tips
        </p>
        <ul className="space-y-1">
          {TIPS.map((t) => (
            <li key={t} className="text-[9.5px] leading-snug text-muted-foreground">• {t}</li>
          ))}
        </ul>
      </div>

      <div className="p-2 grid grid-cols-3 gap-1.5 border-t border-border">
        <button onClick={onListen} title="Listen"
          className={`h-8 rounded-lg flex items-center justify-center ${status === "listening" ? "bg-destructive text-destructive-foreground" : "bg-muted text-foreground"}`}>
          {status === "listening" ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
        <button onClick={onToggleHandsFree} title="Hands-free"
          className={`h-8 rounded-lg flex items-center justify-center ${handsFree ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
          <Radio className="w-3.5 h-3.5" />
        </button>
        <button onClick={onStopSpeak} title="Stop voice"
          className={`h-8 rounded-lg flex items-center justify-center ${status === "speaking" ? "bg-amber-500 text-white" : "bg-muted text-foreground"}`}>
          {status === "speaking" ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </aside>
  );
};

export default VoiceTeacherPanel;
