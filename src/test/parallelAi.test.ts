import { describe, expect, it } from "vitest";
import { applyParallelAiEvent, type MultiModelResponse } from "@/lib/parallelAi";

describe("parallel AI activity updates", () => {
  it("keeps each model in a truthful waiting, processing, analyzing, and completed state", () => {
    let responses: MultiModelResponse[] = [];
    responses = applyParallelAiEvent(responses, { type: "model-status", id: "prova-2.7", name: "Prova 2.7", status: "waiting" });
    expect(responses[0]?.status).toBe("waiting");
    responses = applyParallelAiEvent(responses, { type: "model-start", id: "prova-2.7", name: "Prova 2.7" });
    expect(responses[0]?.status).toBe("processing");
    responses = applyParallelAiEvent(responses, { type: "model-stage", id: "prova-2.7", status: "analyzing" });
    expect(responses[0]?.status).toBe("analyzing");
    responses = applyParallelAiEvent(responses, { type: "model-complete", id: "prova-2.7", latencyMs: 1200 });
    expect(responses[0]).toMatchObject({ status: "completed", latencyMs: 1200 });
  });

  it("keeps a failed model failed while other models can complete", () => {
    let responses: MultiModelResponse[] = [
      { id: "prova-2.7", name: "Prova 2.7", status: "analyzing", content: "" },
      { id: "prova-3.7", name: "Prova 3.7", status: "processing", content: "" },
    ];
    responses = applyParallelAiEvent(responses, { type: "model-complete", id: "prova-2.7", latencyMs: 950 });
    responses = applyParallelAiEvent(responses, { type: "model-failed", id: "prova-3.7", message: "এখন উত্তর দিতে পারেনি।" });
    expect(responses).toMatchObject([
      { id: "prova-2.7", status: "completed", latencyMs: 950 },
      { id: "prova-3.7", status: "failed", error: "এখন উত্তর দিতে পারেনি।" },
    ]);
  });

  it("does not mark a model complete for an unrecognized event", () => {
    const waiting: MultiModelResponse[] = [
      { id: "prova-5.6", name: "Prova 5.6", status: "waiting", content: "" },
    ];
    expect(applyParallelAiEvent(waiting, { type: "provider-ping", id: "prova-5.6" })).toEqual(waiting);
  });
});