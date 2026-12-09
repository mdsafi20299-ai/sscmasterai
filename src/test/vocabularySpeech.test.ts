import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const speech = vi.hoisted(() => ({ speak: vi.fn(), speakSmart: vi.fn(), stopSpeaking: vi.fn(), getAiSettings: vi.fn(() => ({ voiceVolume: 1 })) }));
vi.mock("@/lib/aiAssistant", () => speech);
import { useVocabularySpeech } from "@/hooks/useVocabularySpeech";
describe("word audio behavior", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("plays I then আমি on device without requesting paid fallback", async () => {
    speech.speak.mockImplementation((_text, _settings, callbacks) => { callbacks.onStart(); queueMicrotask(callbacks.onEnd); return true; });
    const { result } = renderHook(useVocabularySpeech);
    await act(async () => { await result.current.play("i","I","আমি"); });
    expect(speech.speak.mock.calls.map((call) => [call[0],call[1].voiceLanguage])).toEqual([["I","en-US"],["আমি","bn-BD"]]);
    expect(speech.speakSmart).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });
  it("stops the previous word before starting another and never advances a cancelled word", async () => {
    speech.speak.mockImplementation((_text,_settings,callbacks) => { callbacks.onStart(); return true; });
    const { result } = renderHook(useVocabularySpeech);
    act(() => { void result.current.play("i","I","আমি"); });
    await waitFor(() => expect(result.current.active).toBe("i"));
    act(() => { void result.current.play("you","You","তুমি"); });
    await waitFor(() => expect(result.current.active).toBe("you"));
    expect(speech.speak.mock.calls.map((call) => call[0])).toEqual(["I","You"]);
    act(() => result.current.stop());
    expect(result.current.active).toBeNull();
    expect(speech.stopSpeaking).toHaveBeenCalled();
  });
  it("reports failure when both device and authenticated fallback are unavailable", async () => {
    speech.speak.mockReturnValue(false);
    speech.speakSmart.mockResolvedValue("off");
    const { result } = renderHook(useVocabularySpeech);
    await act(async () => { await result.current.play("i","I","আমি"); });
    expect(result.current.status).toBe("error");
    expect(speech.speakSmart).toHaveBeenCalledTimes(1);
  });
});
