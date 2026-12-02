// Always-On AI Assistant settings + tiny event bus
export type BubblePosition = "left" | "right";
export type BubbleSize = "sm" | "md" | "lg";
export type VoiceGender = "male" | "female";

export interface AiAssistantSettings {
  enabled: boolean;
  position: BubblePosition;
  size: BubbleSize;
  opacity: number; // 0.3 - 1
  rgbGlow: boolean;
  vibration: boolean;
  soundOnTap: boolean;
  autoHide: boolean;
  hideInFullscreen: boolean;
  alwaysOnTop: boolean;
  autoStart: boolean;
  notificationsEnabled: boolean;
  smartSuggestions: boolean;
  contextAwareness: boolean;
  voiceWake: boolean;
  wakeWord: string;
  /** BCP-47 tag, e.g. bn-BD, en-US, ar-SA, hi-IN ... */
  voiceLanguage: string;

  voiceSpeed: number; // 0.5 - 2
  voicePitch: number; // 0 - 2
  voiceGender: VoiceGender;
  autoListen: boolean;
  voiceReply: boolean;
  screenAnalysis: boolean;
  ocr: boolean;
  errorDetection: boolean;
  navGuidance: boolean;
  privateMode: boolean;
  askBeforeSaving: boolean;
  autoDelete: boolean;
  cloudSync: boolean;
  performance: "high" | "balanced" | "saver";
  aiName: string;
  aiPersonality: "friendly" | "professional" | "tutor" | "buddy";
  pausedUntil: number | null;
}

const KEY = "ssc-ai-assistant-v1";

const DEFAULTS: AiAssistantSettings = {
  enabled: false,
  position: "right",
  size: "md",
  opacity: 1,
  rgbGlow: true,
  vibration: true,
  soundOnTap: false,
  autoHide: false,
  hideInFullscreen: true,
  alwaysOnTop: true,
  autoStart: true,
  notificationsEnabled: false,
  smartSuggestions: true,
  contextAwareness: true,
  voiceWake: false,
  wakeWord: "Hey Master",
  voiceLanguage: "bn-BD",
  voiceSpeed: 1,
  voicePitch: 1,
  voiceGender: "female",
  autoListen: false,
  voiceReply: true,
  screenAnalysis: true,
  ocr: true,
  errorDetection: true,
  navGuidance: true,
  privateMode: false,
  askBeforeSaving: true,
  autoDelete: false,
  cloudSync: false,
  performance: "balanced",
  aiName: "SSC Master AI",
  aiPersonality: "tutor",
  pausedUntil: null,
};

export function getAiSettings(): AiAssistantSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function setAiSettings(patch: Partial<AiAssistantSettings>) {
  const next = { ...getAiSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("ssc-ai-settings", { detail: next }));
  return next;
}

export function subscribeAiSettings(cb: (s: AiAssistantSettings) => void) {
  const handler = (e: Event) => cb((e as CustomEvent).detail);
  window.addEventListener("ssc-ai-settings", handler);
  return () => window.removeEventListener("ssc-ai-settings", handler);
}

export function speak(text: string, s: AiAssistantSettings) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = s.voiceLanguage;
    u.rate = s.voiceSpeed;
    u.pitch = s.voicePitch;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.startsWith(s.voiceLanguage.split("-")[0]));
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore
  }
}

/* ─────────── Backend endpoints ─────────── */
const FN = (name: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`;
const AUTH = { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` };

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  try { window.speechSynthesis?.cancel(); } catch {}
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
}

export type VoiceProvider = "elevenlabs" | "openai" | "device" | "off";
export type VoicePlaybackCallbacks = {
  onStart?: () => void;
  onProgress?: (fraction: number) => void;
  onEnd?: () => void;
  onUnavailable?: () => void;
};

/**
 * Professional voice: server-side ElevenLabs → OpenAI TTS → on-device speech
 * synthesis, so the assistant always talks. No key ever touches the client.
 */
export async function speakSmart(text: string, s: AiAssistantSettings, callbacks?: VoicePlaybackCallbacks): Promise<VoiceProvider> {
  const clean = text.replace(/[#*_`>~]/g, "").replace(/\s+/g, " ").trim().slice(0, 4000);
  if (!clean) return "off";
  stopSpeaking();
  try {
    const res = await fetch(FN("tts"), {
      method: "POST",
      headers: { ...AUTH, "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean, gender: s.voiceGender, lang: s.voiceLanguage }),
    });

    if (res.ok) {
      const provider = (res.headers.get("X-TTS-Provider") as VoiceProvider) || "openai";
      const blob = await res.blob();
      const audio = new Audio(URL.createObjectURL(blob));
      audio.playbackRate = Math.min(2, Math.max(0.5, s.voiceSpeed));
      currentAudio = audio;
      audio.onplay = () => callbacks?.onStart?.();
      audio.ontimeupdate = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          callbacks?.onProgress?.(Math.min(1, Math.max(0, audio.currentTime / audio.duration)));
        }
      };
      audio.onended = () => {
        callbacks?.onProgress?.(1);
        callbacks?.onEnd?.();
        if (currentAudio === audio) currentAudio = null;
      };
      audio.onerror = () => callbacks?.onUnavailable?.();
      await audio.play();
      return provider;
    }
  } catch {
    // network / not configured → fall through
  }
  const hasMatchingDeviceVoice = window.speechSynthesis?.getVoices().some((voice) => voice.lang.toLocaleLowerCase().startsWith(s.voiceLanguage.split("-")[0]?.toLocaleLowerCase() ?? "")) ?? false;
  if (hasMatchingDeviceVoice) callbacks?.onStart?.();
  else callbacks?.onUnavailable?.();
  speak(clean, s);
  return "device";
}

export function pauseSpeaking() {
  try { window.speechSynthesis?.pause(); } catch { /* No device voice is active. */ }
  if (currentAudio && !currentAudio.paused) currentAudio.pause();
}

export function resumeSpeaking() {
  try { window.speechSynthesis?.resume(); } catch { /* No device voice is active. */ }
  if (currentAudio?.paused) void currentAudio.play().catch(() => undefined);
}

/** Short sample used by the voice preview / test UI. */
export async function previewVoice(s: AiAssistantSettings, sample?: string): Promise<VoiceProvider> {
  const line = sample ||
    (s.voiceLanguage.startsWith("bn")
      ? `হ্যালো! আমি ${s.aiName}। আমি তোমাকে পড়াশোনায় সাহায্য করব।`
      : `Hello! I am ${s.aiName}. I'm here to help you study.`);
  return speakSmart(line, s);
}

const readSSE = async (
  res: Response,
  onDelta?: (full: string) => void,
): Promise<string> => {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      try {
        const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
        if (delta) { full += delta; onDelta?.(full); }
      } catch { /* partial frame */ }
    }
  }
  return full;
};

/**
 * Ask the omni assistant anything. Primary brain is the `voice-assistant`
 * function (server-side OpenAI key, SSC Master AI persona); it falls back to
 * the general `chat` function if that path is unavailable.
 */
export async function askAssistant(
  question: string,
  ctx: string,
  onDelta?: (full: string) => void,
  opts?: { lang?: string; history?: { role: "user" | "assistant"; content: string }[] },
): Promise<string> {
  const messages = [
    ...(opts?.history ?? []),
    { role: "user" as const, content: ctx ? `[Screen context: ${ctx}]\n\n${question}` : question },
  ];

  try {
    const res = await fetch(FN("voice-assistant"), {
      method: "POST",
      headers: { ...AUTH, "Content-Type": "application/json" },
      body: JSON.stringify({ messages, lang: opts?.lang || "বাংলা", screen: ctx?.slice(0, 120) }),
    });
    if (res.ok && res.body) return await readSSE(res, onDelta);
  } catch { /* fall through to general chat */ }

  const res = await fetch(FN("chat"), {
    method: "POST",
    headers: { ...AUTH, "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "omni-assistant", messages }),
  });
  if (!res.ok || !res.body) throw new Error(`assistant_failed_${res.status}`);
  return await readSSE(res, onDelta);
}


/* ─────────── Permissions & fail-safe ─────────── */
export type PermState = "granted" | "denied" | "unsupported" | "unknown";

export async function requestMicPermission(): Promise<PermState> {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!navigator.mediaDevices?.getUserMedia || !SR) return "unsupported";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return "granted";
  } catch {
    return "denied";
  }
}

export async function captureScreenText(): Promise<{ ok: boolean; text: string; reason?: string }> {
  // Browsers cannot silently read the screen. We ask for screen-share when the
  // user enabled OCR; otherwise we degrade to reading the visible DOM text.
  try {
    const md: any = navigator.mediaDevices;
    if (md?.getDisplayMedia) {
      const stream = await md.getDisplayMedia({ video: true });
      stream.getTracks().forEach((t: MediaStreamTrack) => t.stop());
      return { ok: true, text: visibleText() };
    }
  } catch {
    return { ok: false, text: visibleText(), reason: "denied" };
  }
  return { ok: false, text: visibleText(), reason: "unsupported" };
}

export function visibleText(limit = 1200): string {
  try {
    return (document.body.innerText || "").replace(/\s+/g, " ").trim().slice(0, limit);
  } catch {
    return "";
  }
}

