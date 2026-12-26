import { getAiSettings, speakSmart, stopSpeaking } from "../aiAssistant";
import { ServerSpeechRecognition, canRecordAudio } from "../serverSpeechRecognition";
import { askSscMasterAi } from "./ai-engine";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type VoiceAssistantState = "idle" | "listening" | "processing" | "speaking" | "error";

export type VoiceAssistantOptions = {
  language?: "bn-BD" | "en-US";
  onStateChange?: (state: VoiceAssistantState) => void;
  onTranscript?: (turn: ChatTurn) => void;
  onError?: (error: Error) => void;
  onAnswer?: (answer: string) => void;
};

/** One-turn-at-a-time voice assistant using SSC Master AI transcription and TTS services. */
export class VoiceAssistant {
  private active = false;
  private generation = 0;
  private state: VoiceAssistantState = "idle";
  private stream: MediaStream | null = null;
  private recognition: ServerSpeechRecognition | null = null;
  private history: ChatTurn[] = [];

  constructor(private readonly options: VoiceAssistantOptions = {}) {}

  get currentState() {
    return this.state;
  }

  async start() {
    if (this.active) return;
    if (!canRecordAudio()) {
      this.fail(new Error("voice_recording_unsupported"));
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.active = true;
      this.listen();
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error("microphone_permission_denied");
      this.fail(error);
      throw error;
    }
  }

  stop() {
    this.active = false;
    this.generation += 1;
    this.stopRecognition();
    stopSpeaking();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.history = [];
    this.setState("idle");
  }

  interrupt() {
    if (!this.active) return;
    this.generation += 1;
    stopSpeaking();
    this.stopRecognition();
    this.listen();
  }

  private listen() {
    if (!this.active || !this.stream) return;
    this.stopRecognition();
    const recognition = new ServerSpeechRecognition(this.stream);
    recognition.lang = this.options.language ?? "bn-BD";
    recognition.onprocessing = () => this.setState("processing");
    recognition.onresult = (event) => {
      const text = String(event.results[0]?.[0]?.transcript ?? "").trim();
      if (text) void this.answer(text);
    };
    recognition.onerror = ({ error }) => {
      if (error !== "no-speech" && this.active) {
        this.options.onError?.(new Error(error));
      }
    };
    recognition.onend = () => {
      if (this.recognition === recognition) this.recognition = null;
      if (this.active && this.state === "listening") {
        window.setTimeout(() => this.listen(), 300);
      }
    };
    this.recognition = recognition;
    this.setState("listening");
    try {
      recognition.start();
    } catch (cause) {
      this.fail(cause instanceof Error ? cause : new Error("voice_recognition_failed"));
    }
  }

  private async answer(question: string) {
    const generation = ++this.generation;
    const userTurn: ChatTurn = { role: "user", content: question };
    this.options.onTranscript?.(userTurn);
    this.history.push(userTurn);
    this.history = this.history.slice(-12);
    this.setState("processing");
    try {
      const answer = await askSscMasterAi(question, {
        language: this.options.language === "en-US" ? "English" : "বাংলা",
        history: this.history.slice(0, -1),
      });
      if (!this.active || generation !== this.generation) return;
      const assistantTurn: ChatTurn = { role: "assistant", content: answer };
      this.history.push(assistantTurn);
      this.history = this.history.slice(-12);
      this.options.onTranscript?.(assistantTurn);
      this.options.onAnswer?.(answer);

      const settings = getAiSettings();
      this.setState("speaking");
      const provider = await speakSmart(answer, {
        ...settings,
        voiceLanguage: this.options.language ?? settings.voiceLanguage,
      }, {
        onStart: () => this.setState("speaking"),
        onEnd: () => {
          if (this.active && generation === this.generation) this.listen();
        },
        onUnavailable: () => {
          if (this.active && generation === this.generation) this.listen();
        },
      });
      if (provider === "off" && this.active && generation === this.generation) this.listen();
    } catch (cause) {
      if (!this.active || generation !== this.generation) return;
      const error = cause instanceof Error ? cause : new Error("voice_assistant_failed");
      this.options.onError?.(error);
      this.setState("error");
      this.listen();
    }
  }

  private stopRecognition() {
    const recognition = this.recognition;
    this.recognition = null;
    if (!recognition) return;
    recognition.onend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onprocessing = null;
    recognition.abort();
  }

  private fail(error: Error) {
    this.active = false;
    this.stopRecognition();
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
