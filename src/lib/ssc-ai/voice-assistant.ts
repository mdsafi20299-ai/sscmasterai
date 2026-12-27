import { getAiSettings, speakSmart, stopSpeaking } from "../aiAssistant";
import {
  canRecordAudio,
  ServerSpeechRecognition,
} from "../serverSpeechRecognition";
import { askSscMasterAi } from "./ai-engine";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type VoiceAssistantState = "idle" | "listening" | "processing" | "speaking" | "paused" | "error";

type RecognitionResult = { isFinal?: boolean; 0?: { transcript?: string } };
type RecognitionEvent = { resultIndex?: number; results: ArrayLike<RecognitionResult> };
type RecognitionErrorEvent = { error: string };

type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type BrowserRecognitionConstructor = new () => BrowserRecognition;
type ActiveRecognition = BrowserRecognition | ServerSpeechRecognition;

type SpeechWindow = Window & {
  SpeechRecognition?: BrowserRecognitionConstructor;
  webkitSpeechRecognition?: BrowserRecognitionConstructor;
  Capacitor?: { isNativePlatform?: () => boolean };
};

export type VoiceAssistantOptions = {
  language?: "bn-BD" | "en-US";
  onStateChange?: (state: VoiceAssistantState) => void;
  onTranscript?: (turn: ChatTurn) => void;
  onInterimTranscript?: (text: string) => void;
  onInputLevel?: (level: number) => void;
  onError?: (error: Error) => void;
  onAnswer?: (answer: string) => void;
  /** Lets the app route recognized speech through its selected model, memory and billing path. */
  onQuestion?: (question: string) => Promise<void>;
};

export const getBrowserSpeechRecognition = (target: SpeechWindow = window) =>
  target.SpeechRecognition ?? target.webkitSpeechRecognition ?? null;

export const shouldUseServerSpeechRecognition = (
  hasBrowserRecognition: boolean,
  isNativePlatform: boolean,
  canRecord: boolean,
) => (!hasBrowserRecognition || isNativePlatform) && canRecord;

const MAX_HISTORY = 12;
const MAX_SILENT_RESTARTS = 20;
const RESTART_DELAY_MS = 350;

export class VoiceAssistant {
  private active = false;
  private paused = false;
  private generation = 0;
  private state: VoiceAssistantState = "idle";
  private stream: MediaStream | null = null;
  private recognition: ActiveRecognition | null = null;
  private recognitionTimer: number | null = null;
  private history: ChatTurn[] = [];
  private language: "bn-BD" | "en-US";
  private starting: Promise<void> | null = null;
  private requestController: AbortController | null = null;
  private useServerRecognition = false;
  private serverFallbackAttempted = false;
  private silentRestarts = 0;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private meterFrame: number | null = null;

  constructor(private readonly options: VoiceAssistantOptions = {}) {
    this.language = options.language ?? "bn-BD";
  }

  get currentState() {
    return this.state;
  }

  get isActive() {
    return this.active;
  }

  get isPaused() {
    return this.paused;
  }

  setLanguage(language: "bn-BD" | "en-US") {
    if (this.language === language) return;
    this.language = language;
    if (this.active && !this.paused && this.state === "listening") this.listen();
  }

  start() {
    if (this.active) return Promise.resolve();
    if (this.starting) return this.starting;
    const generation = ++this.generation;
    this.starting = this.startSession(generation).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  pause() {
    if (!this.active || this.paused) return;
    this.paused = true;
    this.clearRecognitionTimer();
    this.stopRecognition();
    this.stopMeter();
    this.setState("paused");
  }

  resume() {
    if (!this.active) return this.start();
    if (!this.paused) return;
    this.paused = false;
    if (this.stream) this.startMeter(this.stream);
    this.listen();
  }

  interrupt() {
    if (!this.active) return;
    this.generation += 1;
    this.requestController?.abort();
    this.requestController = null;
    stopSpeaking();
    this.paused = false;
    this.clearRecognitionTimer();
    this.stopRecognition();
    this.listen();
  }

  stop() {
    this.active = false;
    this.paused = false;
    this.generation += 1;
    this.requestController?.abort();
    this.requestController = null;
    this.clearRecognitionTimer();
    this.stopRecognition();
    this.stopMeter();
    stopSpeaking();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.history = [];
    this.silentRestarts = 0;
    this.setState("idle");
  }

  private async startSession(generation: number) {
    if (!navigator.mediaDevices?.getUserMedia) {
      const error = new Error("microphone_unsupported");
      this.fail(error);
      throw error;
    }

    const browserRecognition = getBrowserSpeechRecognition(window as SpeechWindow);
    const capacitor = (window as SpeechWindow).Capacitor;
    this.useServerRecognition = shouldUseServerSpeechRecognition(
      Boolean(browserRecognition),
      Boolean(capacitor?.isNativePlatform?.()),
      canRecordAudio(),
    );
    if (!browserRecognition && !this.useServerRecognition) {
      const error = new Error("speech_recognition_unsupported");
      this.fail(error);
      throw error;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== this.generation) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      this.active = true;
      this.paused = false;
      this.silentRestarts = 0;
      this.startMeter(stream);
      this.listen();
    } catch (cause) {
      const denied = cause instanceof DOMException
        && ["NotAllowedError", "PermissionDeniedError"].includes(cause.name);
      const error = denied
        ? new Error("microphone_permission_denied")
        : cause instanceof Error ? cause : new Error("microphone_permission_denied");
      this.fail(error);
      throw error;
    }
  }

  private listen() {
    if (!this.active || this.paused || !this.stream) return;
    this.clearRecognitionTimer();
    this.stopRecognition();
    const speechWindow = window as SpeechWindow;
    const Constructor = getBrowserSpeechRecognition(speechWindow);
    if (this.useServerRecognition) {
      if (!canRecordAudio()) {
        this.fail(new Error("speech_recognition_unsupported"));
        return;
      }
      const recognition = new ServerSpeechRecognition(this.stream);
      recognition.lang = this.language;
      recognition.onlevel = (level) => this.options.onInputLevel?.(level);
      recognition.onprocessing = () => this.setState("processing");
      recognition.onresult = (event) => {
        const text = String(event.results[0]?.[0]?.transcript ?? "").trim();
        if (text) this.handleQuestion(text);
      };
      recognition.onerror = ({ error }) => this.handleRecognitionError(error, recognition);
      recognition.onend = () => {
        if (this.recognition === recognition) this.recognition = null;
        this.restartAfterSilence();
      };
      this.recognition = recognition;
      this.setState("listening");
      try {
        recognition.start();
      } catch (cause) {
        this.fail(cause instanceof Error ? cause : new Error("speech_recognition_start_failed"));
      }
      return;
    }

    if (!Constructor) {
      this.fail(new Error("speech_recognition_unsupported"));
      return;
    }
    const recognition = new Constructor();
    recognition.lang = this.language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    let delivered = false;
    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      const start = Math.max(0, event.resultIndex ?? 0);
      for (let index = start; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = String(result?.[0]?.transcript ?? "");
        if (result?.isFinal) finalText += text;
        else interim += text;
      }
      this.options.onInterimTranscript?.(finalText || interim);
      const final = finalText.trim();
      if (!final) return;
      delivered = true;
      this.silentRestarts = 0;
      this.handleQuestion(final);
    };
    recognition.onerror = ({ error }) => {
      if (error === "no-speech" || error === "aborted") return;
      if (["network", "service-not-allowed", "language-not-supported"].includes(error)
        && !this.serverFallbackAttempted && canRecordAudio()) {
        this.serverFallbackAttempted = true;
        this.useServerRecognition = true;
        this.stopRecognition();
        this.listen();
        return;
      }
      this.handleRecognitionError(error, recognition);
    };
    recognition.onend = () => {
      if (this.recognition === recognition) this.recognition = null;
      if (!delivered) this.restartAfterSilence();
    };
    this.recognition = recognition;
    this.setState("listening");
    try {
      recognition.start();
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error("speech_recognition_start_failed");
      if (!this.serverFallbackAttempted && canRecordAudio()) {
        this.serverFallbackAttempted = true;
        this.useServerRecognition = true;
        this.stopRecognition();
        this.listen();
      } else {
        this.fail(error);
      }
    }
  }

  private async handleQuestion(question: string) {
    const generation = this.generation;
    this.clearRecognitionTimer();
    this.stopRecognition();
    this.options.onInterimTranscript?.("");
    this.silentRestarts = 0;
    const userTurn: ChatTurn = { role: "user", content: question };
    this.options.onTranscript?.(userTurn);
    this.setState("processing");

    if (this.options.onQuestion) {
      try {
        await this.options.onQuestion(question);
        if (this.active && generation === this.generation && !this.paused && this.state === "processing") this.listen();
      } catch (cause) {
        if (!this.active || generation !== this.generation) return;
        this.options.onError?.(cause instanceof Error ? cause : new Error("voice_request_failed"));
        this.setState("error");
        this.scheduleRestart();
      }
      return;
    }

    this.history.push(userTurn);
    this.history = this.history.slice(-MAX_HISTORY);
    const requestController = new AbortController();
    this.requestController = requestController;
    try {
      const answer = await askSscMasterAi(question, {
        language: this.language === "en-US" ? "English" : "বাংলা",
        history: this.history.slice(0, -1),
        signal: requestController.signal,
      });
      if (!this.active || generation !== this.generation) return;
      const assistantTurn: ChatTurn = { role: "assistant", content: answer };
      this.history.push(assistantTurn);
      this.history = this.history.slice(-MAX_HISTORY);
      this.options.onTranscript?.(assistantTurn);
      this.options.onAnswer?.(answer);
      this.setState("speaking");
      let settled = false;
      const resume = () => {
        if (settled) return;
        settled = true;
        if (this.active && generation === this.generation && !this.paused) this.listen();
      };
      const settings = getAiSettings();
      const provider = await speakSmart(answer, {
        ...settings,
        voiceLanguage: this.language,
      }, {
        onStart: () => this.setState("speaking"),
        onEnd: resume,
        onUnavailable: resume,
      });
      if (provider === "off") resume();
    } catch (cause) {
      if (!this.active || generation !== this.generation) return;
      const error = cause instanceof Error ? cause : new Error("voice_assistant_failed");
      if (error.name !== "AbortError") this.options.onError?.(error);
      if (!this.paused) {
        this.setState("error");
        this.scheduleRestart();
      }
    } finally {
      if (this.requestController === requestController) this.requestController = null;
    }
  }

  private handleRecognitionError(error: string, recognition: ActiveRecognition) {
    if (error === "no-speech" || error === "aborted") return;
    if (error === "not-allowed" || error === "service-not-allowed") {
      this.fail(new Error("microphone_permission_denied"));
      return;
    }
    this.options.onError?.(new Error(error));
    if (this.recognition === recognition) this.recognition = null;
    if (this.active && !this.paused) {
      this.setState("error");
      this.scheduleRestart();
    }
  }

  private restartAfterSilence() {
    if (!this.active || this.paused || this.state !== "listening") return;
    if (this.silentRestarts >= MAX_SILENT_RESTARTS) {
      this.fail(new Error("speech_recognition_silence_limit"));
      return;
    }
    this.silentRestarts += 1;
    this.scheduleRestart();
  }

  private scheduleRestart(delay = RESTART_DELAY_MS) {
    this.clearRecognitionTimer();
    this.recognitionTimer = window.setTimeout(() => {
      this.recognitionTimer = null;
      if (!this.active || this.paused) return;
      this.listen();
    }, delay);
  }

  private clearRecognitionTimer() {
    if (this.recognitionTimer !== null) window.clearTimeout(this.recognitionTimer);
    this.recognitionTimer = null;
  }

  private stopRecognition() {
    const recognition = this.recognition;
    this.recognition = null;
    if (!recognition) return;
    recognition.onend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    if (recognition instanceof ServerSpeechRecognition) {
      recognition.onprocessing = null;
      recognition.onlevel = null;
      recognition.abort();
    } else {
      recognition.abort();
    }
  }

  private startMeter(stream: MediaStream) {
    if (typeof window.AudioContext !== "function") return;
    try {
      const context = new window.AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      this.audioContext = context;
      this.analyser = analyser;
      const samples = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (this.analyser !== analyser || !this.active || this.paused) return;
        analyser.getByteTimeDomainData(samples);
        const meanSquare = samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length;
        this.options.onInputLevel?.(Math.min(1, Math.sqrt(meanSquare) * 3));
        this.meterFrame = window.requestAnimationFrame(tick);
      };
      void context.resume().then(() => {
        if (this.active && !this.paused) this.meterFrame = window.requestAnimationFrame(tick);
      }).catch(() => this.options.onInputLevel?.(0));
    } catch {
      this.options.onInputLevel?.(0);
    }
  }

  private stopMeter() {
    if (this.meterFrame !== null) window.cancelAnimationFrame(this.meterFrame);
    this.meterFrame = null;
    this.analyser?.disconnect();
    this.analyser = null;
    if (this.audioContext && this.audioContext.state !== "closed") {
      void this.audioContext.close().catch(() => undefined);
    }
    this.audioContext = null;
    this.options.onInputLevel?.(0);
  }

  private fail(error: Error) {
    this.active = false;
    this.paused = false;
    this.generation += 1;
    this.requestController?.abort();
    this.requestController = null;
    this.clearRecognitionTimer();
    this.stopRecognition();
    this.stopMeter();
    stopSpeaking();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.setState("error");
    this.options.onError?.(error);
  }

  private setState(state: VoiceAssistantState) {
    this.state = state;
    this.options.onStateChange?.(state);
  }
}
