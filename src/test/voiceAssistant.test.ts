import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const voiceMocks = vi.hoisted(() => ({
  askSscMasterAi: vi.fn(),
  getAiSettings: vi.fn(),
  speakSmart: vi.fn(),
  stopSpeaking: vi.fn(),
}));

vi.mock("@/lib/ssc-ai/ai-engine", () => ({ askSscMasterAi: voiceMocks.askSscMasterAi }));
vi.mock("@/lib/aiAssistant", () => ({
  getAiSettings: voiceMocks.getAiSettings,
  speakSmart: voiceMocks.speakSmart,
  stopSpeaking: voiceMocks.stopSpeaking,
}));

import {
  shouldUseServerSpeechRecognition,
  VoiceAssistant,
} from "@/lib/ssc-ai/voice-assistant";

class FakeSpeechRecognition {
  static instances: FakeSpeechRecognition[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  start = vi.fn();
  abort = vi.fn();
  stop = vi.fn();

  constructor() {
    FakeSpeechRecognition.instances.push(this);
  }
}

const track = { stop: vi.fn() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;

function setSpeechRecognition(constructor?: typeof FakeSpeechRecognition) {
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: constructor });
  Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, value: undefined });
}

function setMicrophone(getUserMedia: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
}

describe("VoiceAssistant microphone lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    voiceMocks.getAiSettings.mockReturnValue({ voiceLanguage: "bn-BD" });
    voiceMocks.askSscMasterAi.mockResolvedValue("উত্তর");
    voiceMocks.speakSmart.mockResolvedValue("device");
    FakeSpeechRecognition.instances = [];
    track.stop.mockClear();
    setSpeechRecognition(FakeSpeechRecognition);
    Object.defineProperty(window, "MediaRecorder", { configurable: true, value: undefined });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setSpeechRecognition();
    Object.defineProperty(window, "MediaRecorder", { configurable: true, value: undefined });
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
  });

  it("does not start duplicate microphone or recognition sessions", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    setMicrophone(getUserMedia);
    const assistant = new VoiceAssistant();

    await Promise.all([assistant.start(), assistant.start()]);

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(FakeSpeechRecognition.instances).toHaveLength(1);
    expect(FakeSpeechRecognition.instances[0].start).toHaveBeenCalledTimes(1);
    assistant.stop();
  });

  it("reports denied microphone permission and releases the failed session", async () => {
    setMicrophone(vi.fn().mockRejectedValue(new DOMException("Permission denied", "NotAllowedError")));
    const onError = vi.fn();
    const assistant = new VoiceAssistant({ onError });

    await expect(assistant.start()).rejects.toThrow("microphone_permission_denied");

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "microphone_permission_denied" }));
    expect(assistant.isActive).toBe(false);
  });

  it("rejects unsupported browsers instead of pretending to listen", async () => {
    setSpeechRecognition();
    setMicrophone(vi.fn());
    const assistant = new VoiceAssistant();

    await expect(assistant.start()).rejects.toThrow("speech_recognition_unsupported");
  });

  it("ignores an empty final transcript and keeps the active session available", async () => {
    setMicrophone(vi.fn().mockResolvedValue(stream));
    const onQuestion = vi.fn();
    const assistant = new VoiceAssistant({ onQuestion });
    await assistant.start();

    FakeSpeechRecognition.instances[0].onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "  " } }],
    });

    expect(onQuestion).not.toHaveBeenCalled();
    expect(assistant.isActive).toBe(true);
    assistant.stop();
  });

  it("reports AI failures without speaking an invented answer", async () => {
    setMicrophone(vi.fn().mockResolvedValue(stream));
    voiceMocks.askSscMasterAi.mockRejectedValue(new Error("ai_api_failed"));
    const onError = vi.fn();
    const assistant = new VoiceAssistant({ onError });
    await assistant.start();

    FakeSpeechRecognition.instances[0].onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "আমার প্রশ্ন" } }],
    });

    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "ai_api_failed" })));
    expect(voiceMocks.speakSmart).not.toHaveBeenCalled();
    assistant.stop();
  });

  it("reports text-to-speech failures and returns to a recoverable state", async () => {
    setMicrophone(vi.fn().mockResolvedValue(stream));
    voiceMocks.speakSmart.mockRejectedValue(new Error("tts_failed"));
    const onError = vi.fn();
    const assistant = new VoiceAssistant({ onError });
    await assistant.start();

    FakeSpeechRecognition.instances[0].onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "আমার প্রশ্ন" } }],
    });

    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "tts_failed" })));
    expect(assistant.currentState).toBe("error");
    assistant.stop();
  });

  it("does not start a second recognizer when the chat callback resumes listening", async () => {
    setMicrophone(vi.fn().mockResolvedValue(stream));
    const assistant = new VoiceAssistant({
      onQuestion: async () => {
        assistant.pause();
        assistant.resume();
      },
    });
    await assistant.start();

    FakeSpeechRecognition.instances[0].onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "আমার প্রশ্ন" } }],
    });

    await vi.waitFor(() => expect(FakeSpeechRecognition.instances).toHaveLength(2));
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(FakeSpeechRecognition.instances).toHaveLength(2);
    assistant.stop();
  });

  it("stops recognition and releases the microphone when cancelled", async () => {
    setMicrophone(vi.fn().mockResolvedValue(stream));
    const assistant = new VoiceAssistant();
    await assistant.start();
    const recognition = FakeSpeechRecognition.instances[0];

    assistant.stop();

    expect(recognition.abort).toHaveBeenCalledTimes(1);
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(assistant.currentState).toBe("idle");
    expect(shouldUseServerSpeechRecognition(false, false, true)).toBe(true);
    expect(shouldUseServerSpeechRecognition(true, false, false)).toBe(false);
  });
});
