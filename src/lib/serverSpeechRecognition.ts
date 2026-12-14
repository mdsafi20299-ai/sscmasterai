import { supabase } from "@/integrations/supabase/client";

/**
 * Speech capture that works where the browser has no built-in speech
 * recognition (Android app WebView, Firefox, many phones): records the
 * microphone, detects the end of a sentence by silence, then sends the audio
 * to the authenticated `voice-transcribe` function. Shape mirrors the Web
 * Speech API so the chat screen can use either path.
 */

export type VadState = { speaking: boolean; heardSpeech: boolean; silenceMs: number; elapsedMs: number };
export type VadDecision = "continue" | "finish" | "no-speech";

export const VAD_SPEECH_LEVEL = 0.06;
export const VAD_END_SILENCE_MS = 1200;
export const VAD_NO_SPEECH_MS = 8000;
export const VAD_MAX_UTTERANCE_MS = 30000;

export const initialVadState = (): VadState => ({ speaking: false, heardSpeech: false, silenceMs: 0, elapsedMs: 0 });

/** Pure step of the silence detector: feed the input level (0–1) and time since the last step. */
export function stepVad(state: VadState, level: number, deltaMs: number): { state: VadState; decision: VadDecision } {
  const speaking = level >= VAD_SPEECH_LEVEL;
  const next: VadState = {
    speaking,
    heardSpeech: state.heardSpeech || speaking,
    silenceMs: speaking ? 0 : state.silenceMs + deltaMs,
    elapsedMs: state.elapsedMs + deltaMs,
  };
  if (next.elapsedMs >= VAD_MAX_UTTERANCE_MS) return { state: next, decision: next.heardSpeech ? "finish" : "no-speech" };
  if (!next.heardSpeech) return { state: next, decision: next.elapsedMs >= VAD_NO_SPEECH_MS ? "no-speech" : "continue" };
  return { state: next, decision: next.silenceMs >= VAD_END_SILENCE_MS ? "finish" : "continue" };
}

/** Browser speech recognition is unreliable inside the Android app WebView, so use server transcription there. */
export function prefersServerTranscription(hasBrowserRecognition: boolean): boolean {
  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return !hasBrowserRecognition || Boolean(capacitor?.isNativePlatform?.());
}

export const canRecordAudio = () => typeof window.MediaRecorder === "function" && Boolean(navigator.mediaDevices?.getUserMedia);

const pickMimeType = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((type) => {
  try { return MediaRecorder.isTypeSupported(type); } catch { return false; }
});

export async function transcribeRecording(blob: Blob, language: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("login_required");
  const form = new FormData();
  const type = blob.type || "audio/webm";
  const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
  form.append("audio", new File([blob], `voice.${extension}`, { type: type.split(";")[0] }));
  form.append("language", language.startsWith("en") ? "en-US" : "bn-BD");
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/voice-transcribe`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: form,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body?.error === "string" ? body.error : `transcription_${response.status}`);
  return typeof body?.text === "string" ? body.text.trim() : "";
}

type ResultEvent = { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };

export class ServerSpeechRecognition {
  lang = "bn-BD";
  continuous = false;
  interimResults = true;
  maxAlternatives = 1;
  onresult: ((event: ResultEvent) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  /** Called when recording stops and the audio is being converted to text. */
  onprocessing: (() => void) | null = null;
  /** Real microphone loudness 0..1 on every analysed frame (for visuals only). */
  onlevel: ((level: number) => void) | null = null;

  private recorder: MediaRecorder | null = null;
  private context: AudioContext | null = null;
  private frame: number | null = null;
  private chunks: Blob[] = [];
  private aborted = false;
  private heardSpeech = false;
  private ended = false;

  constructor(private readonly stream: MediaStream) {}

  start() {
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined);
    this.recorder = recorder;
    recorder.ondataavailable = (event) => { if (event.data.size > 0) this.chunks.push(event.data); };
    recorder.onstop = () => void this.finish(recorder.mimeType || mimeType || "audio/webm");
    recorder.start(250);
    this.watchSilence();
  }

  /** Stop listening and transcribe whatever was said. */
  stop() {
    this.stopWatching();
    if (this.recorder && this.recorder.state !== "inactive") this.recorder.stop();
  }

  /** Stop listening and discard the recording. */
  abort() {
    this.aborted = true;
    this.stop();
  }

  private watchSilence() {
    if (typeof window.AudioContext !== "function") return;
    try {
      const context = new window.AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(this.stream).connect(analyser);
      this.context = context;
      const samples = new Uint8Array(analyser.fftSize);
      let vad = initialVadState();
      let last = performance.now();
      const tick = () => {
        if (!this.recorder || this.recorder.state === "inactive") return;
        analyser.getByteTimeDomainData(samples);
        const meanSquare = samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length;
        const now = performance.now();
        const level = Math.min(1, Math.sqrt(meanSquare) * 3);
        this.onlevel?.(level);
        const step = stepVad(vad, level, now - last);
        last = now;
        vad = step.state;
        this.heardSpeech = vad.heardSpeech;
        if (step.decision === "finish") { this.stop(); return; }
        if (step.decision === "no-speech") { this.aborted = true; this.emitError("no-speech"); this.stop(); return; }
        this.frame = window.requestAnimationFrame(tick);
      };
      void context.resume().then(() => { this.frame = window.requestAnimationFrame(tick); });
    } catch {
      this.context = null;
    }
  }

  private stopWatching() {
    if (this.frame !== null) window.cancelAnimationFrame(this.frame);
    this.frame = null;
    if (this.context && this.context.state !== "closed") void this.context.close().catch(() => undefined);
    this.context = null;
  }

  private emitError(error: string) {
    this.onerror?.({ error });
  }

  private async finish(mimeType: string) {
    if (this.ended) return;
    try {
      const blob = new Blob(this.chunks, { type: mimeType });
      this.chunks = [];
      if (this.aborted || blob.size < 1200) {
        if (!this.aborted) this.emitError("no-speech");
        return;
      }
      this.onprocessing?.();
      const transcript = await transcribeRecording(blob, this.lang);
      if (!transcript) { this.emitError("no-speech"); return; }
      this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript } }] });
    } catch (error) {
      this.emitError(error instanceof Error ? error.message : "transcription_failed");
    } finally {
      this.ended = true;
      this.onend?.();
    }
  }
}
