// src/lib/voiceAssistant.ts
// Voice conversation pipeline:
// microphone -> speech recognition -> question -> AI answer (server) -> text -> text-to-speech -> audio.
// Uses the browser Web Speech API. Bangla: bn-BD, English: en-US.
// API keys must stay on the server. The askAI function calls your own endpoint.

// ---------- Types ----------

export type VoiceState = "idle" | "listening" | "processing" | "speaking" | "interrupted" | "error";
export type Lang = "bn-BD" | "en-US";
export type AssistantName = "Surovi" | "Prova" | "Mera" | "Jackson" | "Zero" | "Safi";
export type Role = "user" | "assistant";

export interface ChatTurn {
  role: Role;
  content: string;
}

export interface AssistantProfile {
  /** Part of a browser voice name to prefer, e.g. "Female". Match this to your existing voice config. */
  voiceHint: string;
  rate: number;
  pitch: number;
}

export interface VoiceAssistantOptions {
  assistant: AssistantName;
  /** Sends the question and recent history to your server, returns the answer text. */
  askAI: (question: string, history: ChatTurn[]) => Promise<string>;
  onStateChange?: (state: VoiceState) => void;
  onTranscript?: (role: Role, text: string) => void;
  /** Short status or error messages for the UI. */
  onStatus?: (message: string, level: "info" | "error") => void;
}

// ---------- Assistant identities ----------
// These are placeholders. Replace voiceHint and tuning values with the
// configuration already used in SSC Master AI so each assistant keeps its voice.

export const ASSISTANTS: Record<AssistantName, AssistantProfile> = {
  Surovi: { voiceHint: "Female", rate: 1.0, pitch: 1.1 },
  Prova: { voiceHint: "Female", rate: 1.05, pitch: 1.2 },
  Mera: { voiceHint: "", rate: 0.95, pitch: 1.0 },
  Jackson: { voiceHint: "Male", rate: 1.0, pitch: 0.9 },
  Zero: { voiceHint: "", rate: 1.0, pitch: 1.0 },
  Safi: { voiceHint: "", rate: 0.95, pitch: 1.05 },
};

// ---------- Messages ----------

const MSG = {
  thinking: {
    bn: "দাঁড়াও, প্রশ্নটা একটু বুঝে নিচ্ছি।",
    en: "Hold on, let me understand your question.",
  },
  answering: {
    bn: "উত্তর তৈরি করছি...",
    en: "Preparing the answer...",
  },
  unsupported: {
    bn: "এই ব্রাউজারে ভয়েস সুবিধা নেই। Chrome বা Edge ব্যবহার করে দেখো।",
    en: "Voice is not supported in this browser. Please try Chrome or Edge.",
  },
  micDenied: {
    bn: "মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংস থেকে অনুমতি দাও।",
    en: "Microphone permission was denied. Allow it in your browser settings.",
  },
  micMissing: {
    bn: "মাইক্রোফোন পাওয়া যাচ্ছে না। সংযোগ দেখো।",
    en: "No microphone was found. Please check your device.",
  },
  network: {
    bn: "ইন্টারনেট সংযোগে সমস্যা হচ্ছে। আবার চেষ্টা করো।",
    en: "There is a network problem. Please try again.",
  },
  aiError: {
    bn: "দুঃখিত, এখন উত্তর আনতে পারছি না। একটু পরে আবার চেষ্টা করো।",
    en: "Sorry, I could not get an answer right now. Please try again shortly.",
  },
  ttsError: {
    bn: "উত্তরটি শোনাতে সমস্যা হয়েছে। লেখা অংশটি দেখে নাও।",
    en: "I could not play the spoken answer. Please read the text on screen.",
  },
  noVoice: {
    bn: "এই ডিভাইসে বাংলা কণ্ঠ নেই, তাই ডিফল্ট কণ্ঠে পড়া হবে।",
    en: "No matching voice was found on this device. Using the default voice.",
  },
} as const;

type MsgKey = keyof typeof MSG;

// ---------- Helpers ----------

/** Detect the response language from the text's script. */
export function detectLang(text: string): Lang {
  const bn = (text.match(/[\u0980-\u09FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return bn >= en ? "bn-BD" : "en-US";
}

function getRecognitionCtor(): any | null {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

function isSpeechSupported(): boolean {
  return getRecognitionCtor() !== null && typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(lang: Lang, hint: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.slice(0, 2).toLowerCase();
  const sameLang = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (hint) {
    const hinted = sameLang.find((v) => v.name.toLowerCase().includes(hint.toLowerCase()));
    if (hinted) return hinted;
  }
  return sameLang[0];
}

// ---------- Main class ----------

const MAX_HISTORY = 12;

export class VoiceAssistant {
  private state: VoiceState = "idle";
  private active = false;
  private recognition: any = null;
  private history: ChatTurn[] = [];
  private lang: Lang = "bn-BD";
  /** Increments whenever speech or a pending answer is cancelled, so stale results are ignored. */
  private token = 0;
  private profile: AssistantProfile;
  private readonly opts: VoiceAssistantOptions;

  constructor(opts: VoiceAssistantOptions) {
    this.opts = opts;
    this.profile = ASSISTANTS[opts.assistant];
  }

  get currentState(): VoiceState {
    return this.state;
  }

  get isActive(): boolean {
    return this.active;
  }

  // ----- Public controls -----

  /** Starts the session. Asks for microphone permission before listening. */
  async start(): Promise<void> {
    if (this.active) return;

    if (!isSpeechSupported()) {
      this.fail(this.t("unsupported"));
      return;
    }

    try {
      // Triggers the browser permission prompt. Release the stream right away;
      // the recognizer opens its own.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (err: any) {
      const key: MsgKey = err?.name === "NotFoundError" ? "micMissing" : "micDenied";
      this.fail(this.t(key));
      return;
    }

    this.active = true;
    this.listen();
  }

  /** Ends the whole session: stops speech, the microphone, and clears the history. */
  endSession(): void {
    this.active = false;
    this.token++;
    this.cancelSpeech();
    this.stopRecognition();
    this.history = [];
    this.setState("idle");
  }

  /** Stops the assistant mid-speech (e.g. the user taps the Orb) and goes back to listening. */
  interrupt(): void {
    if (!this.active) return;
    this.token++;
    this.cancelSpeech();
    this.setState("interrupted");
    this.listen();
  }

  // ----- Listening -----

  private listen(): void {
    if (!this.active) return;
    this.stopRecognition();

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      this.fail(this.t("unsupported"));
      return;
    }

    const rec = new Ctor();
    rec.lang = this.lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let gotResult = false;

    rec.onstart = () => this.setState("listening");

    rec.onresult = (event: any) => {
      gotResult = true;
      const text = String(event.results?.[0]?.[0]?.transcript ?? "").trim();
      if (!text) {
        this.listen();
        return;
      }
      this.handleQuestion(text);
    };

    rec.onerror = (event: any) => {
      const code: string = event?.error ?? "";
      // Silence or an aborted session: onend will restart listening.
      if (code === "no-speech" || code === "aborted") return;

      if (code === "not-allowed" || code === "service-not-allowed") {
        this.endSession();
        this.fail(this.t("micDenied"));
        return;
      }
      if (code === "audio-capture") {
        this.endSession();
        this.fail(this.t("micMissing"));
        return;
      }
      if (code === "network") {
        this.endSession();
        this.fail(this.t("network"));
        return;
      }
      // Unsupported language or other errors: report and keep the session open.
      this.opts.onStatus?.(this.t("network"), "error");
    };

    rec.onend = () => {
      // Recognition ends after silence. Restart if we are still waiting for a question.
      if (this.active && this.state === "listening" && !gotResult) {
        setTimeout(() => this.listen(), 300);
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.fail(this.t("network"));
    }
  }

  private stopRecognition(): void {
    if (!this.recognition) return;
    const rec = this.recognition;
    this.recognition = null;
    rec.onend = null;
    rec.onerror = null;
    rec.onresult = null;
    try {
      rec.abort();
    } catch {
      /* already stopped */
    }
  }

  // ----- Answering -----

  private async handleQuestion(question: string): Promise<void> {
    this.stopRecognition();
    const myToken = this.token;

    this.lang = detectLang(question);
    this.opts.onTranscript?.("user", question);
    this.history.push({ role: "user", content: question });
    this.trimHistory();

    this.setState("processing");
    this.opts.onStatus?.(this.t("thinking"), "info");

    let answer: string;
    let failed = false;
    try {
      answer = await this.opts.askAI(question, [...this.history]);
    } catch {
      failed = true;
      answer = this.t("aiError");
    }

    // The session ended or the user interrupted while waiting: drop this answer.
    if (!this.active || myToken !== this.token) return;

    if (failed) this.opts.onStatus?.(answer, "error");

    this.history.push({ role: "assistant", content: answer });
    this.trimHistory();
    this.opts.onTranscript?.("assistant", answer);

    this.speak(answer, detectLang(answer));
  }

  // ----- Speaking -----

  private speak(text: string, lang: Lang): void {
    if (!this.active) return;

    this.cancelSpeech();
    const myToken = ++this.token;

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = this.profile.rate;
    utter.pitch = this.profile.pitch;

    const voice = pickVoice(lang, this.profile.voiceHint);
    if (voice) {
      utter.voice = voice;
    } else {
      this.opts.onStatus?.(this.t("noVoice"), "info");
    }

    utter.onstart = () => {
      if (myToken === this.token) this.setState("speaking");
    };

    utter.onend = () => {
      if (myToken !== this.token) return;
      this.afterSpeech();
    };

    utter.onerror = () => {
      if (myToken !== this.token) return;
      this.opts.onStatus?.(this.t("ttsError"), "error");
      this.afterSpeech();
    };

    window.speechSynthesis.speak(utter);
  }

  private afterSpeech(): void {
    if (!this.active) {
      this.setState("idle");
      return;
    }
    this.listen();
  }

  private cancelSpeech(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  // ----- Helpers -----

  private t(key: MsgKey): string {
    const lang = this.lang === "en-US" ? "en" : "bn";
    return MSG[key][lang];
  }

  private trimHistory(): void {
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(-MAX_HISTORY);
    }
  }

  private fail(message: string): void {
    this.active = false;
    this.setState("error");
    this.opts.onStatus?.(message, "error");
  }

  private setState(next: VoiceState): void {
    if (this.state === next) return;
    this.state = next;
    this.opts.onStateChange?.(next);
  }
}