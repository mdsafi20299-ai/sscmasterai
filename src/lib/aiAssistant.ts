// Always-On AI Assistant settings + tiny event bus
import { supabase } from "@/integrations/supabase/client";
import { selectDeviceVoice } from "@/lib/assistantFace";
import { getVoicePersona, type VoicePersonaId } from "../../supabase/functions/_shared/voice-personas";
import { getVoicePersonaPlaybackRate } from "@/data/voicePersonas";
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
  smokeSpeed: number; // 1, 2, 4 or 8
  voicePitch: number; // 0 - 2
  voiceVolume: number; // 0 - 1
  voiceResponseLength: 1 | 2 | 3;
  voiceGender: VoiceGender;
  voicePersonaId?: VoicePersonaId;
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
  smokeSpeed: 1,
  voicePitch: 1,
  voiceVolume: 1,
  voiceResponseLength: 1,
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
    const saved = JSON.parse(raw) as Partial<AiAssistantSettings>;
    if ((saved.voicePersonaId as string | undefined) === "surovi") saved.voicePersonaId = "cat";
    if ((saved.voicePersonaId as string | undefined) === "alex") saved.voicePersonaId = "jackson";
    if ((saved.voicePersonaId as string | undefined) === "safi") saved.voicePersonaId = "zero";
    // Older builds defaulted the voice to 0.5×. Migrate that legacy default
    // to normal 1× once, while preserving any speed the student chooses later.
    const migrationKey = `${KEY}-normal-speed-migrated`;
    if (saved.voiceSpeed === 0.5 && localStorage.getItem(migrationKey) !== "1") {
      saved.voiceSpeed = 1;
      localStorage.setItem(migrationKey, "1");
    }
    saved.smokeSpeed = typeof saved.smokeSpeed === "number" && Number.isFinite(saved.smokeSpeed) ? 2 ** Math.round(Math.log2(Math.min(8, Math.max(1, saved.smokeSpeed)))) : 1;
    const speedOptions = [1, 1.25, 1.5, 1.75, 2];
    if (typeof saved.voiceSpeed === "number" && !speedOptions.includes(saved.voiceSpeed)) {
      saved.voiceSpeed = speedOptions.reduce((nearest, option) =>
        Math.abs(option - saved.voiceSpeed!) < Math.abs(nearest - saved.voiceSpeed!) ? option : nearest,
      1);
    }
    localStorage.setItem(KEY, JSON.stringify(saved));
    return { ...DEFAULTS, ...saved };
  } catch {
    return { ...DEFAULTS };
  }
}

export function setAiSettings(patch: Partial<AiAssistantSettings>) {
  const next = { ...getAiSettings(), ...patch };
  if (typeof next.smokeSpeed !== "number" || !Number.isFinite(next.smokeSpeed)) next.smokeSpeed = 1;
  next.smokeSpeed = 2 ** Math.round(Math.log2(Math.min(8, Math.max(1, next.smokeSpeed))));
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("ssc-ai-settings", { detail: next }));
  return next;
}

export function subscribeAiSettings(cb: (s: AiAssistantSettings) => void) {
  const handler = (e: Event) => cb((e as CustomEvent).detail);
  window.addEventListener("ssc-ai-settings", handler);
  return () => window.removeEventListener("ssc-ai-settings", handler);
}

export function speak(text: string, s: AiAssistantSettings, callbacks?: VoicePlaybackCallbacks): boolean {
  try {
    if (!("speechSynthesis" in window)) { callbacks?.onUnavailable?.(); return false; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = s.voiceLanguage;
    u.rate = getVoicePersonaPlaybackRate(s.voiceSpeed, s.voicePersonaId);
    u.pitch = getVoicePersona(s.voicePersonaId)?.pitch ?? s.voicePitch;
    u.volume = clampVoiceVolume(s.voiceVolume);
    const voices = window.speechSynthesis.getVoices();
    const match = selectPersonaDeviceVoice(voices, s.voiceLanguage, getVoicePersona(s.voicePersonaId)?.gender ?? s.voiceGender, s.voicePersonaId);
    // Android WebViews may expose an empty voice list while the platform default
    // speech engine is still able to speak. Leave utterance.voice unset in that case.
    if (s.voicePersonaId && voices.length && !match) { callbacks?.onUnavailable?.(); return false; }
    if (match) u.voice = match;
    currentUtterance = u;
    u.onstart = () => callbacks?.onStart?.();
    // Device voices expose no audio stream; each spoken word boundary is the real speech timing signal.
    u.onboundary = () => callbacks?.onAmplitude?.(0.85);
    u.onend = () => { currentUtterance = null; callbacks?.onAmplitude?.(0); callbacks?.onEnd?.(); };
    u.onerror = () => {
      currentUtterance = null;
      callbacks?.onAmplitude?.(0);
      callbacks?.onUnavailable?.();
      callbacks?.onEnd?.();
    };
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    callbacks?.onUnavailable?.();
    return false;
  }
}

/* ─────────── Backend endpoints ─────────── */
const FN = (name: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`;
const authorizedHeaders = async () => {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error("login_required");
  return {
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${data.session.access_token}`,
  };
};

let currentAudio: HTMLAudioElement | null = null;
let audioUrl: string | null = null;
let speechGeneration = 0;
let finishCurrentSpeech: (() => void) | null = null;
let currentUtterance: SpeechSynthesisUtterance | null = null;
let outputAudioContext: AudioContext | null = null;
let outputSource: MediaElementAudioSourceNode | null = null;
let outputAnalyser: AnalyserNode | null = null;
let outputAudio: HTMLAudioElement | null = null;
let outputPlayListener: (() => void) | null = null;
let outputFrame: number | null = null;
let outputAmplitudeCallback: ((level: number) => void) | null = null;

const clampVoiceVolume = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 1));
 
export const detectSpeechLanguage = (text: string, preferred = "bn-BD"): "bn-BD" | "en-US" => {
  const bengaliLetters = (text.match(/[\u0980-\u09FF]/g) ?? []).length;
  const latinLetters = (text.match(/[A-Za-z]/g) ?? []).length;
  if (bengaliLetters > 0 && bengaliLetters >= latinLetters * 0.4) return "bn-BD";
  if (latinLetters > 0 && latinLetters >= bengaliLetters * 0.4) return "en-US";
  return preferred.toLowerCase().startsWith("en") ? "en-US" : "bn-BD";
};

const selectPersonaDeviceVoice = (
  voices: SpeechSynthesisVoice[],
  language: string,
  gender: VoiceGender,
  personaId?: VoicePersonaId,
): SpeechSynthesisVoice | undefined => {
  const languageVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith(language.split("-")[0].toLowerCase()));
  const genderNames = gender === "female"
    ? ["female", "woman", "sara", "shimmer", "zira", "heera", "swara", "nabanita", "coral", "nova"]
    : ["male", "man", "david", "george", "ravi", "bhashkar", "pradeep", "onyx", "echo"];
  const hasRequestedGender = (voice: SpeechSynthesisVoice) => {
    const words = voice.name.toLowerCase().split(/[^a-z0-9]+/u);
    return genderNames.some((name) => words.includes(name) || voice.name.toLowerCase() === name);
  };
  // Never silently substitute an opposite-gender voice.
  const languageGenderVoices = languageVoices.filter(hasRequestedGender);
  const pool = languageGenderVoices.length ? languageGenderVoices : voices.filter(hasRequestedGender);
  if (!pool.length) return undefined;
  const preferredNames: Partial<Record<VoicePersonaId, RegExp>> = {
    cat: /sara|zira|female|woman|shimmer/i,
    prova: /heera|swara|nabanita|female|woman/i,
    mera: /calm|soft|female|woman/i,
    jackson: /george|david|male|man/i,
    zero: /ravi|bhashkar|pradeep|male|man/i,
  };
  const preferred = personaId ? pool.find((voice) => preferredNames[personaId]?.test(voice.name)) : undefined;
  if (preferred) return preferred;
  const order: VoicePersonaId[] = ["cat", "prova", "mera", "jackson", "zero"];
  const index = personaId ? order.indexOf(personaId) : 0;
  return pool[index >= 0 ? index % pool.length : 0] ?? selectDeviceVoice(voices, language, gender);
};

const stopOutputMeterFrame = () => {
  if (outputFrame !== null) window.cancelAnimationFrame(outputFrame);
  outputFrame = null;
  outputAmplitudeCallback?.(0);
};

const releaseOutputMeter = () => {
  stopOutputMeterFrame();
  if (outputAudio && outputPlayListener) outputAudio.removeEventListener("play", outputPlayListener);
  outputSource?.disconnect();
  outputAnalyser?.disconnect();
  if (outputAudioContext && outputAudioContext.state !== "closed") {
    void outputAudioContext.close().catch(() => undefined);
  }
  outputAudioContext = null;
  outputSource = null;
  outputAnalyser = null;
  outputAudio = null;
  outputPlayListener = null;
  outputAmplitudeCallback = null;
};

const startOutputMeterFrame = () => {
  const audio = outputAudio;
  const analyser = outputAnalyser;
  const callback = outputAmplitudeCallback;
  if (!audio || !analyser || !callback || audio.paused || audio.ended || outputFrame !== null) return;
  const samples = new Uint8Array(analyser.fftSize);
  const readLevel = () => {
    if (audio.paused || audio.ended || outputAudio !== audio) {
      outputFrame = null;
      callback(0);
      return;
    }
    analyser.getByteTimeDomainData(samples);
    const meanSquare = samples.reduce((sum, sample) => {
      const centered = (sample - 128) / 128;
      return sum + centered * centered;
    }, 0) / samples.length;
    callback(Math.min(1, Math.sqrt(meanSquare) * 3));
    outputFrame = window.requestAnimationFrame(readLevel);
  };
  outputFrame = window.requestAnimationFrame(readLevel);
};

const connectOutputMeter = async (audio: HTMLAudioElement, callback?: (level: number) => void) => {
  releaseOutputMeter();
  if (!callback || typeof window.AudioContext !== "function") return;
  try {
    const context = new window.AudioContext();
    const source = context.createMediaElementSource(audio);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analyser.connect(context.destination);
    outputAudioContext = context;
    outputSource = source;
    outputAnalyser = analyser;
    outputAudio = audio;
    outputAmplitudeCallback = callback;
    outputPlayListener = () => {
      void context.resume().then(startOutputMeterFrame).catch(() => callback(0));
    };
    audio.addEventListener("play", outputPlayListener);
    await context.resume();
  } catch {
    releaseOutputMeter();
    callback(0);
  }
};

export function stopSpeaking() {
  speechGeneration++;
  // Clear the old completion callback before invoking it: LiveSpeech may
  // synchronously start the next segment from inside that callback.
  const finish = finishCurrentSpeech;
  finishCurrentSpeech = null;
  try { window.speechSynthesis?.cancel(); } catch { /* Speech synthesis may be unavailable in embedded browsers. */ }
  currentUtterance = null;
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  releaseOutputMeter();
  if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  finish?.();
}

export type VoiceProvider = "elevenlabs" | "openai" | "device" | "off";
export type VoicePlaybackCallbacks = {
  onStart?: () => void;
  onProgress?: (fraction: number) => void;
  onAmplitude?: (level: number) => void;
  onEnd?: () => void;
  onUnavailable?: () => void;
};

/**
 * Professional voice: server-side ElevenLabs → OpenAI TTS → on-device speech
 * synthesis, so the assistant always talks. No key ever touches the client.
 */
const SERVER_VOICE_RETRY_MS = 5 * 60_000;
let serverVoiceUnavailableUntil = 0;

async function waitForDeviceVoices(language: string, gender: VoiceGender, personaId?: VoicePersonaId): Promise<SpeechSynthesisVoice | undefined> {
  if (!("speechSynthesis" in window)) return undefined;
  const synthesis = window.speechSynthesis;
  let voices = synthesis.getVoices();
  if (!voices.length) {
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        synthesis.removeEventListener?.("voiceschanged", finish);
        window.clearTimeout(timeout);
        resolve();
      };
      const timeout = window.setTimeout(finish, 350);
      synthesis.addEventListener?.("voiceschanged", finish, { once: true });
      // Some WebViews expose onvoiceschanged but not EventTarget listeners.
      if (!synthesis.addEventListener) synthesis.onvoiceschanged = finish;
    });
    voices = synthesis.getVoices();
  }
  return selectPersonaDeviceVoice(voices, language, gender, personaId);
}

export async function speakSmart(text: string, s: AiAssistantSettings, callbacks?: VoicePlaybackCallbacks): Promise<VoiceProvider> {
  const clean = text.replace(/[#*_`>~]/g, "").replace(/\s+/g, " ").trim().slice(0, 4000);
  if (!clean) return "off";
  const playbackSettings = { ...s, voiceLanguage: detectSpeechLanguage(clean, s.voiceLanguage) };
  stopSpeaking();
  const generation = speechGeneration;
  let didFinish = false;
  const finishPlayback = () => {
    if (didFinish) return;
    didFinish = true;
    if (finishCurrentSpeech === finishPlayback) finishCurrentSpeech = null;
    callbacks?.onEnd?.();
  };
  finishCurrentSpeech = finishPlayback;
  const playbackCallbacks = { ...callbacks, onEnd: finishPlayback };
  try {
    // The server voice just failed: use the device voice at once instead of waiting on another failed request.
    if (Date.now() < serverVoiceUnavailableUntil) throw new Error("server_voice_cooling_down");
    const res = await fetch(FN("tts"), {
      method: "POST",
      headers: { ...(await authorizedHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({
        text: clean,
        gender: s.voiceGender,
        lang: playbackSettings.voiceLanguage,
        ...(s.voicePersonaId ? { personaId: s.voicePersonaId } : {}),
      }),
    });

    if (!res.ok) serverVoiceUnavailableUntil = Date.now() + SERVER_VOICE_RETRY_MS;
    if (res.ok) {
      const provider = (res.headers.get("X-TTS-Provider") as VoiceProvider) || "openai";
      const blob = await res.blob();
      if (generation !== speechGeneration) return "off";
      if (!blob.size || /^(application\/json|text\/)/i.test(blob.type)) throw new Error("tts_response_not_audio");
      audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      audio.playbackRate = getVoicePersonaPlaybackRate(s.voiceSpeed, s.voicePersonaId, provider === "elevenlabs");
      audio.volume = clampVoiceVolume(s.voiceVolume);
      currentAudio = audio;
      await connectOutputMeter(audio, callbacks?.onAmplitude);
      audio.onplay = () => callbacks?.onStart?.();
      audio.ontimeupdate = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          callbacks?.onProgress?.(Math.min(1, Math.max(0, audio.currentTime / audio.duration)));
        }
      };
      audio.onended = () => {
        callbacks?.onProgress?.(1);
        if (currentAudio === audio) stopSpeaking();
      };
      audio.onerror = () => {
        if (currentAudio !== audio || generation !== speechGeneration) return;
        audio.pause();
        currentAudio = null;
        releaseOutputMeter();
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = null;
        // A valid TTS response can still fail to decode/play on some Android
        // WebViews. Retry with the device voice instead of silently ending.
        void waitForDeviceVoices(playbackSettings.voiceLanguage, s.voiceGender, s.voicePersonaId).then(() => {
          if (generation !== speechGeneration) return;
          const personaPitch = s.voicePersonaId ? getVoicePersona(s.voicePersonaId)?.pitch : undefined;
          const deviceSettings = typeof personaPitch === "number" ? { ...s, voicePitch: personaPitch } : s;
          if (!speak(clean, { ...deviceSettings, voiceLanguage: playbackSettings.voiceLanguage }, playbackCallbacks)) {
            callbacks?.onUnavailable?.();
            finishPlayback();
          }
        });
      };
      try {
        await audio.play();
        return provider;
      } catch {
        if (currentAudio === audio) {
          audio.pause();
          currentAudio = null;
          releaseOutputMeter();
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          audioUrl = null;
        }
      }
    }
  } catch {
    // network / not configured → fall through
  }
  if (generation !== speechGeneration) return "off";
  if (!("speechSynthesis" in window)) {
    callbacks?.onUnavailable?.();
    finishPlayback();
    return "off";
  }
  await waitForDeviceVoices(playbackSettings.voiceLanguage, s.voiceGender, s.voicePersonaId);
  if (generation !== speechGeneration) return "off";
  const personaPitch = s.voicePersonaId ? getVoicePersona(s.voicePersonaId)?.pitch : undefined;
  const deviceSettings = typeof personaPitch === "number" ? { ...s, voicePitch: personaPitch } : s;
  if (speak(clean, { ...deviceSettings, voiceLanguage: playbackSettings.voiceLanguage }, playbackCallbacks)) return "device";
  callbacks?.onUnavailable?.();
  finishPlayback();
  return "off";
}

export function pauseSpeaking() {
  try { window.speechSynthesis?.pause(); } catch { /* No device voice is active. */ }
  if (currentAudio && !currentAudio.paused) currentAudio.pause();
  stopOutputMeterFrame();
}

export function resumeSpeaking() {
  try { window.speechSynthesis?.resume(); } catch { /* No device voice is active. */ }
  if (currentAudio?.paused) {
    void outputAudioContext?.resume().then(() => currentAudio?.play()).catch(() => undefined);
  }
}

export function updateVoicePlayback(options: { volume?: number; speed?: number }) {
  if (typeof options.volume === "number") {
    const volume = clampVoiceVolume(options.volume);
    if (currentAudio) currentAudio.volume = volume;
    if (currentUtterance) currentUtterance.volume = volume;
  }
  if (typeof options.speed === "number") {
    const speed = Math.min(2, Math.max(0.5, options.speed));
    if (currentAudio) currentAudio.playbackRate = speed;
    if (currentUtterance) currentUtterance.rate = speed;
  }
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
  const reader = res.body?.getReader();
  if (!reader) throw new Error("assistant_stream_unavailable");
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
  opts?: { lang?: string; history?: { role: "user" | "assistant"; content: string }[]; signal?: AbortSignal },
  imageDataUrl?: string,
): Promise<string> {
  if (imageDataUrl && (!imageDataUrl.startsWith("data:image/jpeg;base64,") || imageDataUrl.length > 2_800_000)) {
    throw new Error("screen_image_invalid");
  }
  const currentUserContent = ctx ? `[Screen context: ${ctx}]\n\n${question}` : question;
  const messages = [
    ...(opts?.history ?? []),
    { role: "user" as const, content: imageDataUrl
      ? [
          { type: "text" as const, text: currentUserContent },
          { type: "image_url" as const, image_url: { url: imageDataUrl } },
        ]
      : currentUserContent },
  ];

  const res = await fetch(FN("voice-assistant"), {
    method: "POST",
    headers: { ...(await authorizedHeaders()), "Content-Type": "application/json" },
    body: JSON.stringify({ messages, lang: opts?.lang || "বাংলা", screen: ctx?.slice(0, 120) }),
    signal: opts?.signal,
  });
  if (!res.ok || !res.body) throw new Error(`assistant_failed_${res.status}`);
  return await readSSE(res, onDelta);
}


/* ─────────── Permissions & fail-safe ─────────── */
export type PermState = "granted" | "denied" | "unsupported" | "unknown";

export async function requestMicPermission(): Promise<PermState> {
  const speechWindow = window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  const SR = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
  // Without built-in recognition, voice still works by recording and transcribing on the server.
  if (!navigator.mediaDevices?.getUserMedia || (!SR && typeof window.MediaRecorder !== "function")) return "unsupported";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return "granted";
  } catch {
    return "denied";
  }
}

export async function captureScreenText(): Promise<{ ok: boolean; text: string; reason?: string }> {
  return { ok: true, text: visibleText() };
}

export type ScreenFrameResult = { ok: true; dataUrl: string } | { ok: false; reason: "unsupported" | "denied" | "capture_failed" };

export async function captureScreenFrame(): Promise<ScreenFrameResult> {
  if (!navigator.mediaDevices?.getDisplayMedia) return { ok: false, reason: "unsupported" };
  let stream: MediaStream | null = null;
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    video.srcObject = stream;
    await video.play();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    if (!video.videoWidth || !video.videoHeight) return { ok: false, reason: "capture_failed" };
    const scale = Math.min(1, 1280 / video.videoWidth, 720 / video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return { ok: false, reason: "capture_failed" };
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    if (dataUrl.length > 2_800_000) return { ok: false, reason: "capture_failed" };
    return { ok: true, dataUrl };
  } catch (error) {
    return { ok: false, reason: error instanceof DOMException && ["NotAllowedError", "AbortError"].includes(error.name) ? "denied" : "capture_failed" };
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  }
}

export function visibleText(limit = 1200): string {
  try {
    return (document.body.innerText || "").replace(/\s+/g, " ").trim().slice(0, limit);
  } catch {
    return "";
  }
}

