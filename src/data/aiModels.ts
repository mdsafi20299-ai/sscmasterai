import { AI_MODEL_POLICY } from "../../supabase/functions/_shared/ai-model-policy";
import prova27Image from "@/assets/ai_model_prova27.webp.asset.json";
import prova37Image from "@/assets/ai_model_prova37.webp.asset.json";
import prova56Image from "@/assets/ai_model_prova56.webp.asset.json";
import superVisionImage from "@/assets/ai_model_supervision.webp.asset.json";

const MODEL_IMAGES: Record<string, string> = {
  "prova-2.7": prova27Image.url,
  "prova-3.7": prova37Image.url,
  "prova-5.6": prova56Image.url,
  "super-vision": superVisionImage.url,
};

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
  imageUrl?: string;
};

export const AI_MODELS: AiModel[] = AI_MODEL_POLICY.map((model) => ({
  ...model,
  capabilities: [...model.capabilities],
  imageUrl: MODEL_IMAGES[model.id],
}));

const KEY = "ssc_ai_model";
const MODE_KEY = "ssc_ai_model_mode";

/** True once the student picked one model themselves; that model then answers every chat until they choose All Model. */
export const prefersSingleModel = (): boolean => {
  try { return localStorage.getItem(MODE_KEY) === "single"; } catch { return false; }
};

export const saveModelMode = (single: boolean) => {
  try { localStorage.setItem(MODE_KEY, single ? "single" : "all"); } catch { /* The choice still holds for this visit. */ }
};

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
  // Picking a model anywhere (chat or the AI Models screen) makes it the one that answers.
  saveModelMode(true);
  window.dispatchEvent(new CustomEvent("ssc-ai-model", { detail: id }));
};
/** The model the student picked, as a request field; empty when they never picked one, so the server default applies. */
export const pickedModelField = (): { aiModel?: string } => prefersSingleModel() ? { aiModel: getActiveModel().id } : {};
