export type MultiModelStatus = "connecting" | "generating" | "completed" | "failed";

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

export const applyParallelAiEvent = (responses: MultiModelResponse[], value: unknown): MultiModelResponse[] => {
  if (!isRecord(value) || typeof value.type !== "string") return responses;
  if (value.type === "model-start" && typeof value.id === "string" && typeof value.name === "string") {
    const existing = responses.find((response) => response.id === value.id);
    const next: MultiModelResponse = {
      id: value.id,
      name: value.name,
      status: "connecting",
      content: existing?.content ?? "",
    };
    return existing
      ? responses.map((response) => response.id === value.id ? next : response)
      : [...responses, next];
  }

  if (typeof value.id !== "string") return responses;
  return responses.map((response) => {
    if (response.id !== value.id) return response;
    if (value.type === "model-delta" && typeof value.content === "string") {
      return { ...response, status: "generating", content: response.content + value.content };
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