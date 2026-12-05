import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: vi.fn() } } }));
import { initialVadState, stepVad, VAD_END_SILENCE_MS, VAD_NO_SPEECH_MS, VAD_MAX_UTTERANCE_MS } from "@/lib/serverSpeechRecognition";

const run = (levels: number[], stepMs = 100) => {
  let state = initialVadState();
  let decision = "continue";
  for (const level of levels) {
    ({ state, decision } = stepVad(state, level, stepMs));
    if (decision !== "continue") break;
  }
  return decision;
};

describe("voice silence detection", () => {
  it("finishes the sentence after the user stops speaking", () => {
    const silent = Array(VAD_END_SILENCE_MS / 100).fill(0);
    expect(run([0.3, 0.3, 0.3, ...silent])).toBe("finish");
  });
  it("keeps listening during a short pause", () => {
    expect(run([0.3, 0.3, 0, 0, 0, 0.3, 0])).toBe("continue");
  });
  it("reports no speech when the user never talks", () => {
    expect(run(Array(VAD_NO_SPEECH_MS / 100).fill(0))).toBe("no-speech");
  });
  it("stops a very long sentence at the maximum length", () => {
    expect(run(Array(VAD_MAX_UTTERANCE_MS / 100).fill(0.3))).toBe("finish");
  });
});
