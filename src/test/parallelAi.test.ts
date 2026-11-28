import { describe, expect, it } from "vitest";
import { applyParallelAiEvent, type MultiModelResponse } from "@/lib/parallelAi";

describe("parallel AI response updates", () => {
  it("keeps independent model responses in separate cards", () => {
    let responses: MultiModelResponse[] = [];
    responses = applyParallelAiEvent(responses, { type: "model-start", id: "a", name: "Model A" });
    responses = applyParallelAiEvent(responses, { type: "model-start", id: "b", name: "Model B" });
    responses = applyParallelAiEvent(responses, { type: "model-delta", id: "a", content: "উত্তর A" });
    responses = applyParallelAiEvent(responses, { type: "model-delta", id: "b", content: "উত্তর B" });
    expect(responses).toMatchObject([
      { id: "a", content: "উত্তর A", status: "generating" },
      { id: "b", content: "উত্তর B", status: "generating" },
    ]);
  });

  it("keeps completed results when a different model fails", () => {
    let responses: MultiModelResponse[] = [
      { id: "a", name: "Model A", status: "generating", content: "done" },
      { id: "b", name: "Model B", status: "generating", content: "" },
    ];
    responses = applyParallelAiEvent(responses, { type: "model-complete", id: "a", latencyMs: 1200 });
    responses = applyParallelAiEvent(responses, { type: "model-failed", id: "b", message: "এখন উত্তর দিতে পারেনি।" });
    expect(responses).toMatchObject([
      { id: "a", status: "completed", content: "done", latencyMs: 1200 },
      { id: "b", status: "failed", content: "", error: "এখন উত্তর দিতে পারেনি।" },
    ]);
  });
});