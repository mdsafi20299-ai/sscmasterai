import { useEffect, useRef, useState } from "react";
import VoiceHeartbeat from "@/components/voice/VoiceHeartbeat";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, MessageSquare, ScanLine, Camera, Languages, FileText,
  Lightbulb, Settings2, EyeOff, Power, X, Loader2, Square, Send,
} from "lucide-react";
import {
  getAiSettings, setAiSettings, subscribeAiSettings, speakSmart, stopSpeaking,
  askAssistant, requestMicPermission, visibleText, captureScreenFrame,
  type AiAssistantSettings,
} from "@/lib/aiAssistant";
import { ServerSpeechRecognition, canRecordAudio, prefersServerTranscription } from "@/lib/ssc-ai/speech-recognition";
import AIMessageRenderer from "@/components/AIMessageRenderer";
import AnimatedBubbleOrb from "@/components/AnimatedBubbleOrb";
import { Button } from "@/components/ui/button";
import { questionExpression, shouldRestartListening, type AssistantExpression } from "@/lib/assistantFace";
import { useAuth } from "@/contexts/AuthContext";

// Some routes should never show the bubble (auth screen)
const HIDDEN_ROUTES = ["/auth"];

const sizeMap = { sm: 52, md: 64, lg: 78 } as const;

const FloatingAiBubble = () => {
  const { user } = useAuth();
  const [s, setS] = useState<AiAssistantSettings>(() => getAiSettings());
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [expression, setExpression] = useState<AssistantExpression>("cute");
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [pendingScreen, setPendingScreen] = useState<{ dataUrl: string; question: string; label: string } | null>(null);
  const [screenSending, setScreenSending] = useState(false);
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
  const voiceSessionRef = useRef(false);
  const assistantBusyRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const startRecognizerRef = useRef<(() => void) | null>(null);
  const finishSpeechRef = useRef<(() => void) | null>(null);
  const historyRef = useRef<{ role: "user" | "assistant"; content: string }[]>([]);
  const requestGenerationRef = useRef(0);
  const mouthLevelRef = useRef(0);
  const micLevelRef = useRef(0);

  useEffect(() => subscribeAiSettings(setS), []);

  useEffect(() => {
    if (!s.enabled || s.pausedUntil && s.pausedUntil > Date.now() || HIDDEN_ROUTES.some((route) => location.pathname.startsWith(route))) {
      requestGenerationRef.current++;
      voiceSessionRef.current = false;
      setVoiceActive(false);
      setListening(false);
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
      recRef.current?.abort();
      stopSpeaking();
      finishSpeechRef.current?.();
    }
  }, [s.enabled, s.pausedUntil, location.pathname]);

  useEffect(() => {
    historyRef.current = [];
    requestGenerationRef.current++;
    setAnswer("");
    setTranscript("");
    setPendingScreen(null);
    setOpen(false);
    voiceSessionRef.current = false;
    setVoiceActive(false);
    setListening(false);
    recRef.current?.abort();
    stopSpeaking();
    finishSpeechRef.current?.();
  }, [user?.id]);

  useEffect(() => () => {
    requestGenerationRef.current++;
    voiceSessionRef.current = false;
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    recRef.current?.abort();
    stopSpeaking();
    finishSpeechRef.current?.();
  }, []);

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
  const scheduleVoiceRestart = () => {
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    restartTimerRef.current = window.setTimeout(() => {
      restartTimerRef.current = null;
      if (shouldRestartListening(voiceSessionRef.current, assistantBusyRef.current)) startRecognizerRef.current?.();
    }, 650);
  };

  const ask = async (question: string, imageDataUrl?: string): Promise<boolean> => {
    if (!question.trim() || assistantBusyRef.current) return false;
    setExpression(questionExpression(question));
    assistantBusyRef.current = true;
    const requestGeneration = requestGenerationRef.current;
    if (voiceSessionRef.current) {
      try { recRef.current?.stop(); } catch { /* recognition may already have ended */ }
    }
    setOpen(true);
    setAnswer("");
    setThinking(true);
    setNotice(null);
    try {
      const full = await askAssistant(question, currentContext, (text) => { if (requestGeneration === requestGenerationRef.current) setAnswer(text); }, { lang: "বাংলা", history: historyRef.current }, imageDataUrl);
      if (requestGeneration !== requestGenerationRef.current) return false;
      historyRef.current = [...historyRef.current, { role: "user" as const, content: question }, { role: "assistant" as const, content: full }].slice(-16);
      setThinking(false);
      if (s.voiceReply && full) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            setSpeaking(false);
            finishSpeechRef.current = null;
            resolve();
          };
          finishSpeechRef.current = finish;
          void speakSmart(full, { ...s, voiceLanguage: "bn-BD" }, {
            onStart: () => setSpeaking(true),
            onAmplitude: (level) => { mouthLevelRef.current = level; },
            onEnd: () => { mouthLevelRef.current = 0; finish(); },
            onUnavailable: () => { setNotice("এই ডিভাইসে নির্বাচিত ভয়েস পাওয়া যায়নি।"); finish(); },
          }).then((via) => {
            if (via === "device") setNotice("ডিভাইসের ভয়েসে উত্তর বলা হচ্ছে।");
            if (via === "off") finish();
          }).catch(finish);
        });
      }
      return true;
    } catch (error) {
      setThinking(false);
      const code = error instanceof Error ? error.message : "";
      setNotice(code === "login_required"
        ? "ভয়েস সহকারী ব্যবহার করতে sign in করো।"
        : code === "screen_image_invalid"
          ? "Screen image খুব বড় বা সঠিক format-এ নেই। আবার capture করো।"
          : "উত্তর আনা যায়নি। ইন্টারনেট চেক করে আবার চেষ্টা করো।");
      return false;
    } finally {
      setThinking(false);
      assistantBusyRef.current = false;
      if (voiceSessionRef.current) scheduleVoiceRestart();
    }
  };

  const startRecognition = () => {
    if (!voiceSessionRef.current) return;
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (prefersServerTranscription(Boolean(SR)) && canRecordAudio()) {
      void startServerRecognition();
      return;
    }
    if (!SR) {
      voiceSessionRef.current = false;
      setVoiceActive(false);
      setListening(false);
      setNotice("এই ব্রাউজারে Voice সাপোর্ট নেই — Chrome/Edge-এ চেষ্টা করো।");
      return;
    }
    const rec = new SR();
    rec.lang = "bn-BD";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let interim = "";
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      if (finalText.trim() && !assistantBusyRef.current) {
        const question = finalText.trim();
        setTranscript(question);
        try { rec.stop(); } catch { /* recognition may already have ended */ }
        void ask(question);
      } else if (interim) setTranscript(interim);
    };
    rec.onend = () => {
      setListening(false);
      if (voiceSessionRef.current && !assistantBusyRef.current) scheduleVoiceRestart();
    };
    rec.onerror = (event: any) => {
      setListening(false);
      if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
        voiceSessionRef.current = false;
        setVoiceActive(false);
        setNotice("মাইক্রোফোনের অনুমতি বন্ধ — ব্রাউজার সেটিংস থেকে অনুমতি দাও।");
      } else if (voiceSessionRef.current && !assistantBusyRef.current) scheduleVoiceRestart();
    };
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); scheduleVoiceRestart(); }
  };
  startRecognizerRef.current = startRecognition;

  // Android app and browsers without built-in recognition: record, detect silence, transcribe on the server.
  const startServerRecognition = async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      voiceSessionRef.current = false;
      setVoiceActive(false);
      setListening(false);
      setNotice("মাইক্রোফোনের অনুমতি বন্ধ — ফোন বা ব্রাউজার সেটিংস থেকে অনুমতি দাও।");
      return;
    }
    if (!voiceSessionRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
    const rec = new ServerSpeechRecognition(stream);
    rec.lang = "bn-BD";
    rec.onlevel = (level) => { micLevelRef.current = level; };
    rec.onprocessing = () => { micLevelRef.current = 0; setListening(false); setThinking(true); };
    rec.onresult = (event) => {
      const question = event.results[0]?.[0]?.transcript?.trim();
      setThinking(false);
      if (question && !assistantBusyRef.current) {
        setTranscript(question);
        void ask(question);
      }
    };
    rec.onerror = (event) => {
      setThinking(false);
      if (event.error !== "no-speech") setNotice("কথা বোঝা যায়নি, আবার বলো।");
    };
    rec.onend = () => {
      micLevelRef.current = 0;
      stream.getTracks().forEach((track) => track.stop());
      setListening(false);
      if (voiceSessionRef.current && !assistantBusyRef.current) scheduleVoiceRestart();
    };
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { stream.getTracks().forEach((track) => track.stop()); setListening(false); scheduleVoiceRestart(); }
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
    voiceSessionRef.current = true;
    setVoiceActive(true);
    setOpen(true);
    setTranscript("");
    setNotice(null);
    startRecognizerRef.current?.();
  };

  const stopVoice = () => {
    voiceSessionRef.current = false;
    setVoiceActive(false);
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    restartTimerRef.current = null;
    try {
      const active = recRef.current;
      if (active instanceof ServerSpeechRecognition) active.abort();
      else active?.stop();
    } catch {}
    setListening(false);
  };

  const requestScreenCapture = async (label: string, question: string) => {
    setNotice(null);
    const result = await captureScreenFrame();
    if ("reason" in result) {
      setNotice(result.reason === "unsupported" ? "এই ব্রাউজারে Screen share সাপোর্ট নেই।" : result.reason === "denied" ? "Screen share বাতিল হয়েছে; কোনো ছবি পাঠানো হয়নি।" : "Screen capture করা যায়নি; আবার চেষ্টা করো।");
      return;
    }
    setPendingScreen({ dataUrl: result.dataUrl, label, question });
  };

  const actions = [
    { icon: voiceActive ? Square : Mic, label: voiceActive ? "Stop microphone" : "Voice Chat", onClick: () => (voiceSessionRef.current ? stopVoice() : void startVoice()) },
    { icon: MessageSquare, label: "Ask", onClick: () => { navigate("/chat"); setOpen(false); } },
    { icon: ScanLine, label: "Screen share", onClick: () => void requestScreenCapture("Screen share", `আমি এখন "${currentContext}" স্ক্রিনে আছি। ছবিতে যা দেখা যাচ্ছে তা step-by-step বাংলায় বুঝিয়ে দাও।`) },
    { icon: Camera, label: "Screenshot", onClick: () => void requestScreenCapture("Screenshot review", `এই স্ক্রিনশটটি বিশ্লেষণ করো। দৃশ্যমান সমস্যা, ভুল বা গুরুত্বপূর্ণ অংশগুলো বাংলায় ব্যাখ্যা করো।`) },
    { icon: Languages, label: "Translate", onClick: () =>
      ask(`এই স্ক্রিনের লেখা সহজ বাংলায় অনুবাদ করো: "${visibleText(700)}"`) },
    { icon: FileText, label: "Summarize", onClick: () =>
      ask(`এই স্ক্রিনের বিষয়বস্তু ৫টি বুলেটে সংক্ষেপ করো: "${visibleText(900)}"`) },
    { icon: Lightbulb, label: "Suggest", onClick: () =>
      ask(`আমি "${currentContext}" স্ক্রিনে আছি। এখন আমার জন্য সেরা ৩টি smart suggestion দাও।`) },
    { icon: Settings2, label: "Settings", onClick: () => { navigate("/profile/always-on-ai"); setOpen(false); } },
    { icon: EyeOff, label: "Hide 5m", onClick: () => { setAiSettings({ pausedUntil: Date.now() + 5 * 60 * 1000 }); setOpen(false); } },
    { icon: Power, label: "Turn OFF", danger: true, onClick: () => { stopVoice(); stopSpeaking(); finishSpeechRef.current?.(); setAiSettings({ enabled: false }); setOpen(false); } },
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
          zIndex: open ? 9997 : 9999,
          opacity: s.opacity,
          touchAction: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="relative h-full w-full rounded-full">
          <AnimatedBubbleOrb className="h-full w-full" alt="SSC Master AI assistant bubble" active={listening || thinking || speaking} expression={thinking ? "thinking" : listening ? "listening" : speaking && expression === "cute" ? "speaking" : expression} blinking rgbGlow={s.rgbGlow} mouthLevelRef={speaking ? mouthLevelRef : undefined} />
            {(listening || thinking || speaking) && (
              <span className="absolute inset-0 rounded-full ring-4 ring-emerald-400 animate-pulse" />
            )}
          {(listening || thinking || speaking) && (
            <VoiceHeartbeat state={listening ? "listening" : thinking ? "thinking" : "speaking"} inputLevel={0} outputLevel={0} inputLevelRef={micLevelRef} outputLevelRef={mouthLevelRef} className="pointer-events-none absolute -bottom-6 left-1/2 h-5 w-20 -translate-x-1/2" />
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
            className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", damping: 22 }}
              className="relative w-[min(92vw,28rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-card border border-border rounded-3xl shadow-elevated p-4"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`${s.aiName} assistant menu`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center">
                    <AnimatedBubbleOrb className="h-6 w-6" active={speaking || thinking} expression={thinking ? "thinking" : expression} blinking rgbGlow={s.rgbGlow} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{s.aiName}</p>
                    <p className="text-[10px] text-muted-foreground">on: {currentContext}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {speaking && (
                    <Button variant="ghost" size="icon" onClick={() => { stopSpeaking(); finishSpeechRef.current?.(); setSpeaking(false); }}
                      className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center" aria-label="Stop voice">
                      <Square className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  )}
                  <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {voiceActive && (
                <div className="mb-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
                  <div className="flex items-center justify-between gap-2"><VoiceHeartbeat state={listening ? "listening" : thinking ? "thinking" : speaking ? "speaking" : "idle"} inputLevel={0} outputLevel={0} inputLevelRef={micLevelRef} outputLevelRef={mouthLevelRef} className="h-10 min-w-0 flex-1" /><span className="sr-only" role="status" aria-live="polite">{listening ? "শুনছি" : thinking ? "ভাবছি" : speaking ? "উত্তর বলছি" : "মাইক্রোফোন চালু"}</span><Button type="button" variant="ghost" size="icon" aria-label="Stop microphone" title="মাইক্রোফোন বন্ধ করো" onClick={stopVoice}><Square className="h-4 w-4" /></Button></div>
                  <p className="text-sm text-foreground min-h-[20px]">{transcript || "…"}</p>
                </div>
              )}

              {notice && (
                <div className="mb-3 p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">{notice}</p>
                </div>
              )}

              {pendingScreen && <section className="mb-3 space-y-2 border-y border-border py-3" aria-label="Screen image preview">
                <p className="text-[11px] font-semibold text-foreground">{pendingScreen.label} · পাঠানোর আগে দেখে নাও</p>
                <img src={pendingScreen.dataUrl} alt="Captured screen preview" className="max-h-48 w-full border border-border object-contain" />
                <p className="text-[10px] leading-relaxed text-muted-foreground">তুমি নিশ্চিত না করলে এই ছবিটি AI-কে পাঠানো হবে না। ছবিটি chat history-তে সংরক্ষণ করা হয় না।</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" disabled={screenSending} onClick={async () => { setScreenSending(true); const sent = await ask(pendingScreen.question, pendingScreen.dataUrl); setScreenSending(false); if (sent) setPendingScreen(null); }}>{screenSending ? "পাঠানো হচ্ছে…" : "AI-কে পাঠাও"}</Button>
                  <Button type="button" size="sm" variant="outline" disabled={screenSending} onClick={() => setPendingScreen(null)}>বাতিল</Button>
                </div>
              </section>}

              {(thinking || answer) && (
                <div className="mb-3 p-3 rounded-2xl bg-muted/50 border border-border max-h-56 overflow-y-auto">
                  {thinking && !answer && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> ভাবছি…
                    </p>
                  )}
                  {answer && <AIMessageRenderer mode={thinking ? "streaming" : "static"}>{answer}</AIMessageRenderer>}
                </div>
              )}

              {/* type-to-ask */}
              <form
                onSubmit={(e) => { e.preventDefault(); const q = typed; void ask(q).then((sent) => { if (sent) setTyped(""); }); }}
                className="mb-3 flex items-center gap-2"
              >
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="যেকোনো প্রশ্ন লিখো…"
                  className="flex-1 bg-muted/50 border border-border rounded-2xl px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <Button type="submit" size="icon" disabled={thinking || speaking || !typed.trim()} className="w-9 h-9 shrink-0" aria-label="Send">
                  <Send className="w-4 h-4" />
                </Button>
              </form>

              <div className="grid grid-cols-4 gap-2">
                {actions.map((a) => (
                  <Button variant="outline"
                    key={a.label}
                    onClick={a.onClick}
                    className={`h-auto min-h-16 whitespace-normal flex flex-col items-center gap-1 p-2 rounded-lg border active:scale-95 transition-transform ${
                      (a as any).danger ? "bg-destructive/10 border-destructive/30 text-destructive"
                        : "bg-muted/40 border-border text-foreground"
                    }`}
                  >
                    <a.icon className="w-5 h-5" />
                    <span className="text-[9px] font-semibold text-center leading-tight">{a.label}</span>
                  </Button>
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
