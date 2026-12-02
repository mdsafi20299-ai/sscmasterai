export type MultiModelStatus = "waiting" | "processing" | "analyzing" | "completed" | "failed";

export type MultiModelResponse = {
  id: string;
  name: string;
  status: MultiModelStatus;
  content: string;
  latencyMs?: number;
  error?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isModelStatus = (value: unknown): value is MultiModelStatus =>
  value === "waiting" || value === "processing" || value === "analyzing" || value === "completed" || value === "failed";

const upsertResponse = (responses: MultiModelResponse[], next: MultiModelResponse) => {
  const existing = responses.some((response) => response.id === next.id);
  return existing
    ? responses.map((response) => response.id === next.id ? { ...response, ...next } : response)
    : [...responses, next];
};

export const applyParallelAiEvent = (responses: MultiModelResponse[], value: unknown): MultiModelResponse[] => {
  if (!isRecord(value) || typeof value.type !== "string") return responses;

  if (value.type === "model-status" && typeof value.id === "string" && typeof value.name === "string" && isModelStatus(value.status)) {
    const previous = responses.find((response) => response.id === value.id);
    return upsertResponse(responses, {
      id: value.id,
      name: value.name,
      status: value.status,
      content: previous?.content ?? "",
    });
  }

  if (value.type === "model-start" && typeof value.id === "string" && typeof value.name === "string") {
    const previous = responses.find((response) => response.id === value.id);
    return upsertResponse(responses, {
      id: value.id,
      name: value.name,
      status: "processing",
      content: previous?.content ?? "",
    });
  }

  if (typeof value.id !== "string") return responses;
  return responses.map((response) => {
    if (response.id !== value.id) return response;
    if (value.type === "model-stage" && value.status === "analyzing") {
      return { ...response, status: "analyzing" };
    }
    if (value.type === "model-complete") {
      return { ...response, status: "completed", latencyMs: typeof value.latencyMs === "number" ? value.latencyMs : undefined };
    }
    if (value.type === "model-failed") {
      return { ...response, status: "failed", error: typeof value.message === "string" ? value.message : "উত্তর তৈরি হয়নি।" };
    }
    return response;
  });
};