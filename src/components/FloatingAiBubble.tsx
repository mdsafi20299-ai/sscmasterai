import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MessageSquare, ScanLine, Camera, Languages, FileText,
  Lightbulb, Settings2, EyeOff, Power, X, Volume2, Loader2, Square, Send,
} from "lucide-react";
import {
  getAiSettings, setAiSettings, subscribeAiSettings, speakSmart, stopSpeaking,
  askAssistant, requestMicPermission, visibleText,
  type AiAssistantSettings,
} from "@/lib/aiAssistant";
import logo from "@/assets/app-logo.png";

// Some routes should never show the bubble (auth screen)
const HIDDEN_ROUTES = ["/auth"];

const sizeMap = { sm: 52, md: 64, lg: 78 } as const;

const FloatingAiBubble = () => {
  const [s, setS] = useState<AiAssistantSettings>(() => getAiSettings());
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const raw = localStorage.getItem("ssc-ai-bubble-pos");
      if (raw) return JSON.parse(raw);
    } catch {}
    return { x: window.innerWidth - 80, y: window.innerHeight / 2 };
  });
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const recRef = useRef<any>(null);

  useEffect(() => subscribeAiSettings(setS), []);

  // reposition to right/left based on setting
  useEffect(() => {
    const w = window.innerWidth;
    setPos((p) => ({
      x: s.position === "right" ? w - (sizeMap[s.size] + 16) : 16,
      y: p.y,
    }));
  }, [s.position, s.size]);

  const size = sizeMap[s.size];
  const paused = s.pausedUntil && s.pausedUntil > Date.now();
  const hiddenByRoute = HIDDEN_ROUTES.some((r) => location.pathname.startsWith(r));

  if (!s.enabled || paused || hiddenByRoute) return null;

  // Drag handlers
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: pos.x, oy: pos.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    const nx = Math.min(Math.max(0, dragRef.current.ox + dx), window.innerWidth - size);
    const ny = Math.min(Math.max(60, dragRef.current.oy + dy), window.innerHeight - size - 40);
    setPos({ x: nx, y: ny });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    const dx = Math.abs(e.clientX - d.startX);
    const dy = Math.abs(e.clientY - d.startY);
    if (dx < 4 && dy < 4) {
      setOpen((o) => !o);
      if (s.vibration && "vibrate" in navigator) (navigator as any).vibrate(15);
    } else {
      localStorage.setItem("ssc-ai-bubble-pos", JSON.stringify(pos));
    }
  };

  const currentContext = (() => {
    const p = location.pathname;
    if (p.startsWith("/trading")) return "Trading module";
    if (p.startsWith("/chat")) return "AI Chat";
    if (p.startsWith("/questions")) return "Question Bank";
    if (p.startsWith("/exam")) return "Exam";
    if (p.startsWith("/notes")) return "Notes";
    if (p.startsWith("/image-create")) return "Image Create";
    if (p.startsWith("/profile")) return "Profile";
    return "Home";
  })();

  /* ── Ask inside the bubble (no page change) ── */
  const ask = async (question: string) => {
    if (!question.trim()) return;
    setOpen(true);
    setAnswer("");
    setThinking(true);
    setNotice(null);
    try {
      const full = await askAssistant(question, currentContext, setAnswer);
      setThinking(false);
      if (s.voiceReply && full) {
        setSpeaking(true);
        const via = await speakSmart(full, s);
        if (via === "device") setNotice("ElevenLabs voice চালু নেই — ডিভাইস ভয়েসে বলছি।");
        setSpeaking(false);
      }
    } catch {
      setThinking(false);
      setAnswer("");
      setNotice("উত্তর আনা যায়নি। ইন্টারনেট চেক করে আবার চেষ্টা করো।");
    }
  };

  const startVoice = async () => {
    const perm = await requestMicPermission();
    if (perm === "unsupported") {
      setNotice("এই ব্রাউজারে Voice সাপোর্ট নেই — টেক্সটে লিখে জিজ্ঞাসা করো (Chrome/Edge-এ ভয়েস কাজ করে)।");
      return;
    }
    if (perm === "denied") {
      setNotice("মাইক্রোফোন পারমিশন বন্ধ — ব্রাউজার সেটিংস থেকে অনুমতি দাও। ততক্ষণ টেক্সটে জিজ্ঞাসা করা যাবে।");
      return;
    }
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = s.voiceLanguage;
    rec.continuous = false;
    rec.interimResults = true;
    rec._finalText = "";
    rec.onresult = (e: any) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) rec._finalText += e.results[i][0].transcript;
      }
      setTranscript(text);
    };
    rec.onend = () => {
      setListening(false);
      const final = (rec._finalText || "").trim();
      if (final) ask(final);
    };
    rec.onerror = () => {
      setListening(false);
      setNotice("ভয়েস শোনা যায়নি — আবার চেষ্টা করো বা লিখে জিজ্ঞাসা করো।");
    };
    recRef.current = rec;
    setListening(true);
    setTranscript("");
    setNotice(null);
    rec.start();
  };

  const stopVoice = () => {
    try { recRef.current?.stop(); } catch {}
    setListening(false);
  };

  const actions = [
    { icon: Mic, label: "Voice Chat", onClick: () => (listening ? stopVoice() : startVoice()) },
    { icon: MessageSquare, label: "Ask", onClick: () => { navigate("/chat"); setOpen(false); } },
    { icon: ScanLine, label: "Explain Screen", onClick: () =>
      ask(`আমি এখন "${currentContext}" স্ক্রিনে আছি। স্ক্রিনের লেখা: "${visibleText(700)}"। এই পেজে কী করা যায় step-by-step বাংলায় বুঝিয়ে দাও।`) },
    { icon: Camera, label: "Screenshot", onClick: () =>
      ask(`স্ক্রিনে যা দেখছি তা বিশ্লেষণ করো: "${visibleText(700)}" — সমস্যা বা ভুল থাকলে ধরিয়ে দাও।`) },
    { icon: Languages, label: "Translate", onClick: () =>
      ask(`এই স্ক্রিনের লেখা সহজ বাংলায় অনুবাদ করো: "${visibleText(700)}"`) },
    { icon: FileText, label: "Summarize", onClick: () =>
      ask(`এই স্ক্রিনের বিষয়বস্তু ৫টি বুলেটে সংক্ষেপ করো: "${visibleText(900)}"`) },
    { icon: Lightbulb, label: "Suggest", onClick: () =>
      ask(`আমি "${currentContext}" স্ক্রিনে আছি। এখন আমার জন্য সেরা ৩টি smart suggestion দাও।`) },
    { icon: Settings2, label: "Settings", onClick: () => { navigate("/profile/always-on-ai"); setOpen(false); } },
    { icon: EyeOff, label: "Hide 5m", onClick: () => { setAiSettings({ pausedUntil: Date.now() + 5 * 60 * 1000 }); setOpen(false); } },
    { icon: Power, label: "Turn OFF", danger: true, onClick: () => { stopSpeaking(); setAiSettings({ enabled: false }); setOpen(false); } },
  ];

  return (
    <>
      {/* Bubble */}
      <motion.div
        drag={false}
        style={{
          position: "fixed",
          left: pos.x,
          top: pos.y,
          width: size,
          height: size,
          zIndex: 9999,
          opacity: s.opacity,
          touchAction: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="relative w-full h-full">
          <span className="absolute inset-0 rounded-full border-2 border-primary/40 animate-ping" />
          <div
            className={`relative w-full h-full rounded-full flex items-center justify-center overflow-hidden ${s.rgbGlow ? "rgb-glow" : ""}`}
            style={{
              background: "radial-gradient(circle at 30% 30%, hsl(217 91% 55%), hsl(240 60% 20%))",
              border: "2.5px solid rgba(255,255,255,0.7)",
              boxShadow: s.rgbGlow ? undefined : "0 8px 24px hsl(var(--primary) / 0.5)",
            }}
          >
            <img src={logo} alt="AI" className="w-[70%] h-[70%] object-contain drop-shadow" />
            {(listening || thinking || speaking) && (
              <span className="absolute inset-0 rounded-full ring-4 ring-emerald-400 animate-pulse" />
            )}
          </div>
          {(listening || thinking || speaking) && (
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap flex items-center gap-1">
              <Volume2 className="w-2.5 h-2.5" />
              {listening ? "Listening…" : thinking ? "Thinking…" : "Speaking…"}
            </div>
          )}
        </div>
      </motion.div>

      {/* Action overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9998] bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", damping: 22 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[92%] max-w-md bg-card border border-border rounded-3xl shadow-elevated p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center">
                    <img src={logo} alt="" className="w-6 h-6 object-contain" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{s.aiName}</p>
                    <p className="text-[10px] text-muted-foreground">on: {currentContext}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {speaking && (
                    <button onClick={() => { stopSpeaking(); setSpeaking(false); }}
                      className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center" aria-label="Stop voice">
                      <Square className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  )}
                  <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {listening && (
                <div className="mb-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
                  <p className="text-[10px] font-bold text-emerald-600 mb-1">🎙️ শুনছি...</p>
                  <p className="text-sm text-foreground min-h-[20px]">{transcript || "…"}</p>
                </div>
              )}

              {notice && (
                <div className="mb-3 p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">{notice}</p>
                </div>
              )}

              {(thinking || answer) && (
                <div className="mb-3 p-3 rounded-2xl bg-muted/50 border border-border max-h-56 overflow-y-auto">
                  {thinking && !answer && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> ভাবছি…
                    </p>
                  )}
                  {answer && <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{answer}</p>}
                </div>
              )}

              {/* type-to-ask */}
              <form
                onSubmit={(e) => { e.preventDefault(); const q = typed; setTyped(""); ask(q); }}
                className="mb-3 flex items-center gap-2"
              >
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="যেকোনো প্রশ্ন লিখো…"
                  className="flex-1 bg-muted/50 border border-border rounded-2xl px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <button type="submit" className="w-9 h-9 rounded-2xl gradient-primary text-primary-foreground flex items-center justify-center" aria-label="Send">
                  <Send className="w-4 h-4" />
                </button>
              </form>

              <div className="grid grid-cols-4 gap-2">
                {actions.map((a) => (
                  <button
                    key={a.label}
                    onClick={a.onClick}
                    className={`flex flex-col items-center gap-1 p-2 rounded-2xl border active:scale-95 transition-transform ${
                      (a as any).danger ? "bg-destructive/10 border-destructive/30 text-destructive"
                        : "bg-muted/40 border-border text-foreground"
                    }`}
                  >
                    <a.icon className="w-5 h-5" />
                    <span className="text-[9px] font-semibold text-center leading-tight">{a.label}</span>
                  </button>
                ))}
              </div>

              <p className="text-[9px] text-center text-muted-foreground mt-3">
                SSC Master AI · Always-On · Voice + Screen Context
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingAiBubble;
