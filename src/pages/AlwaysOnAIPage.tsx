import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Info, Cpu, Activity, Battery, MemoryStick, Sparkles,
  Move, Maximize2, Palette, Zap, Vibrate, Volume2, EyeOff, Lock,
  Bell, Shield, KeyRound, Trash2, RefreshCw, Play, TestTube, Save,
  Mic, Languages, Gauge, ScanLine, Brain, Bot, PowerOff, Eye, HardDrive,
  Camera, MessageCircle, Wifi, Fingerprint,
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import FancyToggle from "@/components/FancyToggle";
import { useToast } from "@/hooks/use-toast";
import {
  getAiSettings, setAiSettings, subscribeAiSettings, speak, speakSmart, previewVoice,
  requestMicPermission, captureScreenText, stopSpeaking,
  type AiAssistantSettings, type BubbleSize, type BubblePosition, type PermState,
} from "@/lib/aiAssistant";
import { LANGUAGES } from "@/contexts/LanguageContext";
import AnimatedBubbleOrb from "@/components/AnimatedBubbleOrb";


const Section = ({ title, icon: Icon, children }: any) => (
  <div className="bg-card rounded-2xl border border-border shadow-card p-4">
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4 text-primary" />
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
    </div>
    <div className="space-y-2">{children}</div>
  </div>
);

const Row = ({ icon: Icon, label, hint, right }: any) => (
  <div className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
    <div className="flex items-center gap-2.5 min-w-0">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground shrink-0" />}
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground truncate">{label}</p>
        {hint && <p className="text-[10px] text-muted-foreground truncate">{hint}</p>}
      </div>
    </div>
    <div className="shrink-0">{right}</div>
  </div>
);

const Chip = ({ active, onClick, children }: any) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
      active ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
    }`}
  >
    {children}
  </button>
);

const AlwaysOnAIPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [s, setS] = useState<AiAssistantSettings>(() => getAiSettings());
  const [uptime, setUptime] = useState("00h 00m");
  const [micPerm, setMicPerm] = useState<PermState>("unknown");
  const [screenPerm, setScreenPerm] = useState<PermState>("unknown");

  useEffect(() => subscribeAiSettings(setS), []);

  useEffect(() => {
    const key = "ssc-ai-uptime-start";
    if (s.enabled) {
      if (!localStorage.getItem(key)) localStorage.setItem(key, String(Date.now()));
    } else {
      localStorage.removeItem(key);
      setUptime("00h 00m");
      return;
    }
    const tick = () => {
      const start = parseInt(localStorage.getItem(key) || String(Date.now()));
      const m = Math.floor((Date.now() - start) / 60000);
      setUptime(`${String(Math.floor(m / 60)).padStart(2, "0")}h ${String(m % 60).padStart(2, "0")}m`);
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [s.enabled]);

  const update = (patch: Partial<AiAssistantSettings>) => setAiSettings(patch);

  const pause = (min: number) => {
    update({ pausedUntil: Date.now() + min * 60_000 });
    toast({ title: `⏸️ ${min} মিনিটের জন্য pause করা হয়েছে` });
  };

  const resetBubble = () => {
    localStorage.removeItem("ssc-ai-bubble-pos");
    update({ position: "right", size: "md", opacity: 1 });
    toast({ title: "🔄 Bubble reset" });
  };

  const [testing, setTesting] = useState(false);
  const [provider, setProvider] = useState<string>("—");
  const [sample, setSample] = useState("");

  const PROVIDER_LABEL: Record<string, string> = {
    elevenlabs: "✅ ElevenLabs (premium natural voice)",
    openai: "✅ OpenAI voice (server-side key)",
    device: "🔉 Device voice (fallback)",
    off: "—",
  };

  const testAi = async (custom?: string) => {
    setTesting(true);
    stopSpeaking();
    toast({ title: "🔊 Voice test চালু হচ্ছে…" });
    try {
      const via = await previewVoice(s, custom?.trim() || undefined);
      setProvider(via);
      toast({ title: PROVIDER_LABEL[via] || via });
    } finally {
      setTesting(false);
    }
  };



  return (
    <AppLayout>
      {/* Header */}
      <div className="gradient-hero px-4 pt-4 pb-6 rounded-b-3xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4 text-primary-foreground" />
          </button>
          <div className="w-11 h-11 rounded-full bg-primary-foreground/15 backdrop-blur flex items-center justify-center border-2 border-primary-foreground/30">
            <AnimatedBubbleOrb className="h-10 w-10" active={s.enabled} blinking={s.enabled} rgbGlow={s.rgbGlow} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-primary-foreground truncate">Always-On AI Assistant</p>
            <p className="text-[10px] text-primary-foreground/70 truncate">
              চালু করলে {s.aiName} এই অ্যাপ খোলা থাকা অবস্থায় ভাসমান থাকবে
            </p>
          </div>
          <FancyToggle value={s.enabled} onChange={(v) => update({ enabled: v, pausedUntil: null })} />
        </div>
      </div>

      <div className="px-3 -mt-3 pb-8 space-y-3">
        {/* Status Card */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${s.enabled ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"}`} />
              <span className="text-xs font-bold text-foreground">
                Status: {s.enabled ? (s.pausedUntil && s.pausedUntil > Date.now() ? "Paused" : "Active in app") : "Inactive"}
              </span>
            </div>
            <button onClick={() => toast({ title: "ℹ️ Always-On AI keeps assisting you across all app screens." })}>
              <Info className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <StatBox icon={Activity} label="Uptime" value={uptime} />
            <StatBox icon={Cpu} label="AI Model" value="Gemini" />
            <StatBox icon={Battery} label="Battery" value="Not measured" />
            <StatBox icon={MemoryStick} label="RAM" value="Not measured" />
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center">
            AI Version: 1.0.0 · {s.aiPersonality} · {s.voiceLanguage}
          </p>
        </div>

        {/* Live Preview */}
        <Section title="Live Preview" icon={Eye}>
          <div className="relative h-40 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 overflow-hidden flex items-center justify-end pr-6">
            <div className="absolute top-2 left-3 text-[9px] text-white/60">10:30 AM · Preview</div>
            <AnimatedBubbleOrb className="h-16 w-16" active={s.enabled} blinking={s.enabled} rgbGlow={s.rgbGlow} />
          </div>
        </Section>

        {/* Bubble Settings */}
        <Section title="Bubble Settings" icon={Palette}>
          <Row icon={Move} label="Position" right={
            <div className="flex gap-1">
              {(["left", "right"] as BubblePosition[]).map((p) => (
                <Chip key={p} active={s.position === p} onClick={() => update({ position: p })}>{p.toUpperCase()}</Chip>
              ))}
            </div>
          } />
          <Row icon={Maximize2} label="Size" right={
            <div className="flex gap-1">
              {(["sm", "md", "lg"] as BubbleSize[]).map((sz) => (
                <Chip key={sz} active={s.size === sz} onClick={() => update({ size: sz })}>{sz.toUpperCase()}</Chip>
              ))}
            </div>
          } />
          <div className="py-2 border-b border-border/40">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-foreground flex items-center gap-2"><Palette className="w-4 h-4 text-muted-foreground" />Opacity</span>
              <span className="text-[10px] font-bold text-primary">{Math.round(s.opacity * 100)}%</span>
            </div>
            <input type="range" min={30} max={100} value={s.opacity * 100}
              onChange={(e) => update({ opacity: parseInt(e.target.value) / 100 })}
              className="w-full accent-primary" />
          </div>
          <Row icon={Zap} label="RGB Glow" right={<FancyToggle value={s.rgbGlow} onChange={(v) => update({ rgbGlow: v })} />} />
          <Row icon={Vibrate} label="Vibration on tap" right={<FancyToggle value={s.vibration} onChange={(v) => update({ vibration: v })} />} />
          <Row icon={Volume2} label="Sound on tap" right={<FancyToggle value={s.soundOnTap} onChange={(v) => update({ soundOnTap: v })} />} />
          <Row icon={EyeOff} label="Auto Hide (idle)" right={<FancyToggle value={s.autoHide} onChange={(v) => update({ autoHide: v })} />} />
          <Row icon={EyeOff} label="Hide in Fullscreen" right={<FancyToggle value={s.hideInFullscreen} onChange={(v) => update({ hideInFullscreen: v })} />} />
          <Row icon={Lock} label="Floating bubble" hint="শুধু SSC Master AI-এর ভেতরে দেখা যায়" right={<span className="text-[10px] font-bold text-muted-foreground">App only</span>} />
        </Section>

        {/* AI Behavior */}
        <Section title="AI Assistant Behavior" icon={Brain}>
          <Row icon={Sparkles} label="Smart Suggestions" right={<FancyToggle value={s.smartSuggestions} onChange={(v) => update({ smartSuggestions: v })} />} />
          <Row icon={Bot} label="Context Awareness" hint="AI knows which screen you're on" right={<FancyToggle value={s.contextAwareness} onChange={(v) => update({ contextAwareness: v })} />} />
        </Section>

        <Section title="Notifications" icon={Bell}>
          <Row icon={Bell} label="Browser notification permission" hint="Only asks after you turn this on" right={<FancyToggle value={s.notificationsEnabled} onChange={async (enabled) => {
            if (!enabled) {
              update({ notificationsEnabled: false });
              return;
            }
            if (!("Notification" in window)) {
              toast({ title: "এই browser-এ notification নেই", description: "সহকারীটি অ্যাপের ভেতরেই কাজ করবে।" });
              return;
            }
            const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
            const allowed = permission === "granted";
            update({ notificationsEnabled: allowed });
            if (!allowed) toast({ title: "Notification অনুমতি দেওয়া হয়নি", description: "চাইলে browser settings থেকে পরে অনুমতি দিতে পারো।" });
          }} />} />
          <p className="text-[10px] leading-relaxed text-muted-foreground">এই web preview-তে background notification service নেই; অনুমতি না দিলে browser notification-ও চালু হয় না।</p>
        </Section>

        <Section title="Background Activity" icon={Activity}>
          <Row icon={Activity} label="Assistant availability" hint="অন্য app বা বন্ধ অবস্থায় কাজ করে না" right={<span className="text-[10px] font-bold text-muted-foreground">App খোলা থাকলে</span>} />
          <Row icon={Play} label="Auto start after boot" hint="এই web preview-তে সমর্থিত নয়" right={<span className="text-[10px] font-bold text-muted-foreground">Unavailable</span>} />
        </Section>

        {/* Voice */}
        <Section title="Voice Assistant" icon={Mic}>
          <Row icon={Mic} label="Voice Wake" hint={`Say "${s.wakeWord}"`} right={<FancyToggle value={s.voiceWake} onChange={(v) => update({ voiceWake: v })} />} />
          <Row icon={Languages} label="Voice Language" right={
            <select
              value={s.voiceLanguage}
              onChange={(e) => update({ voiceLanguage: e.target.value })}
              className="bg-muted text-foreground text-[11px] font-semibold rounded-lg px-2 py-1 max-w-[140px] outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.speech}>{l.flag} {l.name}</option>
              ))}
            </select>
          } />

          <div className="py-2 border-b border-border/40">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-foreground flex items-center gap-2"><Gauge className="w-4 h-4 text-muted-foreground" />Speed</span>
              <span className="text-[10px] font-bold text-primary">{s.voiceSpeed.toFixed(1)}x</span>
            </div>
            <input type="range" min={0.5} max={2} step={0.1} value={s.voiceSpeed}
              onChange={(e) => update({ voiceSpeed: parseFloat(e.target.value) })}
              className="w-full accent-primary" />
          </div>
          <div className="py-2 border-b border-border/40">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-foreground flex items-center gap-2"><Gauge className="w-4 h-4 text-muted-foreground" />Pitch</span>
              <span className="text-[10px] font-bold text-primary">{s.voicePitch.toFixed(1)}</span>
            </div>
            <input type="range" min={0} max={2} step={0.1} value={s.voicePitch}
              onChange={(e) => update({ voicePitch: parseFloat(e.target.value) })}
              className="w-full accent-primary" />
          </div>
          <Row icon={Mic} label="Voice Gender" right={
            <div className="flex gap-1">
              <Chip active={s.voiceGender === "female"} onClick={() => update({ voiceGender: "female" })}>♀ Female</Chip>
              <Chip active={s.voiceGender === "male"} onClick={() => update({ voiceGender: "male" })}>♂ Male</Chip>
            </div>
          } />
          <Row icon={Mic} label="Auto Listen" right={<FancyToggle value={s.autoListen} onChange={(v) => update({ autoListen: v })} />} />
          <Row icon={Volume2} label="Voice Reply" right={<FancyToggle value={s.voiceReply} onChange={(v) => update({ voiceReply: v })} />} />
        </Section>

        {/* Voice Preview & Real-time Test */}
        <Section title="Voice Preview & Test" icon={Volume2}>
          <p className="text-[11px] text-muted-foreground">
            নির্বাচিত ভাষা ({s.voiceLanguage}) ও {s.voiceGender === "male" ? "♂ Male" : "♀ Female"} ভয়েসে
            SSC Master AI কেমন শোনায় তা এখানেই শুনে নাও।
          </p>
          <textarea
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            rows={2}
            placeholder="নিজের লেখা দিয়ে টেস্ট করো (খালি রাখলে ডিফল্ট বাক্য বলবে)…"
            className="w-full bg-muted rounded-xl p-2.5 text-xs text-foreground outline-none resize-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => testAi(sample)}
              disabled={testing}
              className="px-3 py-2 rounded-xl gradient-primary text-primary-foreground text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" /> {testing ? "Playing…" : "Preview Voice"}
            </button>
            <button
              onClick={() => { stopSpeaking(); setTesting(false); }}
              className="px-3 py-2 rounded-xl bg-muted text-[11px] font-bold flex items-center gap-1.5"
            >
              <PowerOff className="w-3.5 h-3.5" /> Stop
            </button>
            <button
              onClick={() => testAi(s.voiceLanguage.startsWith("bn")
                ? "চলো একটা প্রশ্ন সমাধান করি। প্রথমে সূত্রটা মনে করো, তারপর মান বসাও।"
                : "Let's solve a question. First recall the formula, then substitute the values.")}
              className="px-3 py-2 rounded-xl bg-muted text-[11px] font-bold flex items-center gap-1.5"
            >
              <TestTube className="w-3.5 h-3.5" /> Tutor sample
            </button>
          </div>
          <div className="text-[10px] text-muted-foreground pt-1">
            Active voice engine: <span className="font-bold text-foreground">{PROVIDER_LABEL[provider] || provider}</span>
          </div>
        </Section>



        {/* Screen AI */}
        <Section title="Screen AI" icon={ScanLine}>
          <Row icon={ScanLine} label="Screen Analysis" right={<FancyToggle value={s.screenAnalysis} onChange={(v) => update({ screenAnalysis: v })} />} />
          <Row icon={ScanLine} label="OCR (text detection)" right={<FancyToggle value={s.ocr} onChange={(v) => update({ ocr: v })} />} />
          <Row icon={Shield} label="Error Detection" right={<FancyToggle value={s.errorDetection} onChange={(v) => update({ errorDetection: v })} />} />
          <Row icon={MessageCircle} label="Navigation Guidance" right={<FancyToggle value={s.navGuidance} onChange={(v) => update({ navGuidance: v })} />} />
        </Section>

        {/* Permissions */}
        <Section title="Permissions Required" icon={Fingerprint}>
          <p className="text-[10px] text-muted-foreground -mt-1 mb-1">
            পারমিশন না দিলে Assistant সীমিত মোডে চলবে — টেক্সটে প্রশ্ন করা ও পেজের লেখা পড়া তখনও কাজ করবে।
          </p>
          <Row icon={Mic} label="Microphone (Voice)" hint={
            micPerm === "granted" ? "✅ অনুমতি দেওয়া আছে"
              : micPerm === "denied" ? "⛔ ব্লক করা — ব্রাউজার সেটিংস থেকে অনুমতি দাও"
              : micPerm === "unsupported" ? "এই ব্রাউজারে ভয়েস সাপোর্ট নেই" : "এখনো চাওয়া হয়নি"
          } right={
            <Chip active={micPerm === "granted"} onClick={async () => {
              const r = await requestMicPermission();
              setMicPerm(r);
              toast({ title: r === "granted" ? "🎤 মাইক চালু" : r === "denied" ? "মাইক ব্লক করা" : "ভয়েস সাপোর্ট নেই" });
            }}>{micPerm === "granted" ? "Allowed" : "Allow"}</Chip>
          } />
          <Row icon={Camera} label="Visible page text" hint={
            screenPerm === "granted" ? "✅ বর্তমান পেজের লেখা পড়া যাবে"
              : screenPerm === "denied" ? "⛔ অনুমতি বাতিল"
              : screenPerm === "unsupported" ? "পেজের লেখা পড়া যাচ্ছে না" : "Screen share শুধু Bubble থেকে, প্রতিবার নিশ্চিত করে"
          } right={
            <Chip active={screenPerm === "granted"} onClick={async () => {
              const r = await captureScreenText();
              setScreenPerm(r.ok ? "granted" : r.reason === "denied" ? "denied" : "unsupported");
              toast({ title: r.ok ? "বর্তমান পেজের লেখা পড়া যায়" : "সীমিত মোডে চলবে" });
            }}>{screenPerm === "granted" ? "Tested" : "Test"}</Chip>
          } />
          <Row icon={Eye} label="Display over app (Bubble)" right={<span className="text-[10px] font-bold text-emerald-500">Allowed</span>} />
          <Row icon={HardDrive} label="Local Storage (settings save)" right={<span className="text-[10px] font-bold text-emerald-500">Allowed</span>} />
        </Section>


        {/* Privacy */}
        <Section title="Privacy" icon={Shield}>
          <Row icon={Shield} label="Private Mode" right={<FancyToggle value={s.privateMode} onChange={(v) => update({ privateMode: v })} />} />
          <Row icon={KeyRound} label="Ask before saving" right={<FancyToggle value={s.askBeforeSaving} onChange={(v) => update({ askBeforeSaving: v })} />} />
          <Row icon={Trash2} label="Auto delete history" right={<FancyToggle value={s.autoDelete} onChange={(v) => update({ autoDelete: v })} />} />
          <Row icon={Wifi} label="Cloud Sync" right={<FancyToggle value={s.cloudSync} onChange={(v) => update({ cloudSync: v })} />} />
        </Section>

        {/* Performance */}
        <Section title="Performance" icon={Gauge}>
          <Row label="Mode" right={
            <div className="flex gap-1">
              <Chip active={s.performance === "high"} onClick={() => update({ performance: "high" })}>⚡ High</Chip>
              <Chip active={s.performance === "balanced"} onClick={() => update({ performance: "balanced" })}>⚖️ Balanced</Chip>
              <Chip active={s.performance === "saver"} onClick={() => update({ performance: "saver" })}>🔋 Saver</Chip>
            </div>
          } />
        </Section>

        {/* Advanced */}
        <Section title="Advanced" icon={Cpu}>
          <div className="py-2 border-b border-border/40">
            <label className="text-xs font-medium text-foreground">AI Name</label>
            <input value={s.aiName} onChange={(e) => update({ aiName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-muted text-sm text-foreground border border-border" />
          </div>
          <Row label="Personality" right={
            <div className="flex gap-1 flex-wrap justify-end">
              {(["friendly", "professional", "tutor", "buddy"] as const).map((p) => (
                <Chip key={p} active={s.aiPersonality === p} onClick={() => update({ aiPersonality: p })}>{p}</Chip>
              ))}
            </div>
          } />
        </Section>

        {/* Emergency */}
        <Section title="Emergency Controls" icon={PowerOff}>
          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => pause(5)} className="py-2 rounded-xl bg-muted text-xs font-bold">⏸️ 5 min</button>
            <button onClick={() => pause(30)} className="py-2 rounded-xl bg-muted text-xs font-bold">⏸️ 30 min</button>
            <button onClick={() => pause(60 * 12)} className="py-2 rounded-xl bg-muted text-xs font-bold">⏸️ Today</button>
            <button onClick={() => { update({ enabled: false }); setTimeout(() => update({ enabled: true }), 400); toast({ title: "🔄 AI Restarted" }); }}
              className="py-2 rounded-xl bg-muted text-xs font-bold col-span-1"><RefreshCw className="w-3 h-3 inline mr-1" />Restart</button>
            <button onClick={resetBubble} className="py-2 rounded-xl bg-muted text-xs font-bold col-span-1">🎯 Reset Bubble</button>
            <button onClick={() => update({ enabled: false })}
              className="py-2 rounded-xl bg-destructive/15 text-destructive text-xs font-bold col-span-1">Disable</button>
          </div>
        </Section>

        {/* Bottom Actions */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button onClick={() => testAi()} className="py-3 rounded-2xl bg-muted text-sm font-bold flex items-center justify-center gap-2">
            <TestTube className="w-4 h-4" /> Test AI
          </button>
          <button onClick={() => toast({ title: "✅ Settings saved" })}
            className="py-3 rounded-2xl gradient-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 shadow-elevated">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>

        <button
          onClick={() => update({ enabled: false })}
          className="w-full py-3 rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive text-sm font-bold flex items-center justify-center gap-2"
        >
          <PowerOff className="w-4 h-4" /> Turn Off AI Assistant
        </button>
      </div>
    </AppLayout>
  );
};

const StatBox = ({ icon: Icon, label, value }: any) => (
  <div className="bg-muted/50 rounded-xl p-2 flex flex-col items-center">
    <Icon className="w-3.5 h-3.5 text-primary mb-0.5" />
    <span className="text-[11px] font-bold text-foreground">{value}</span>
    <span className="text-[8px] text-muted-foreground">{label}</span>
  </div>
);

export default AlwaysOnAIPage;
