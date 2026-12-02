import { AI_MODEL_POLICY } from "../../supabase/functions/_shared/ai-model-policy";

export type AiModel = {
  id: string;
  name: string;
  emoji: string;
  power: string;
  detail: string;
  speed: string;
  persona: string;
  premium: boolean;
  engineId: string;
  engineName: string;
  capabilities: readonly string[];
};

export const AI_MODELS: AiModel[] = AI_MODEL_POLICY.map((model) => ({
  ...model,
  capabilities: [...model.capabilities],
}));

const KEY = "ssc_ai_model";

export const getActiveModel = (): AiModel => {
  try {
    const id = localStorage.getItem(KEY);
    return AI_MODELS.find((model) => model.id === id) || AI_MODELS[1];
  } catch {
    return AI_MODELS[1];
  }
};

export const setActiveModel = (id: string) => {
  if (!AI_MODELS.some((model) => model.id === id)) return;
  localStorage.setItem(KEY, id);
  window.dispatchEvent(new CustomEvent("ssc-ai-model", { detail: id }));
};