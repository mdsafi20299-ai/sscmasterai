import { askAssistant } from "../aiAssistant";
import { validateAnswer } from "./answer-validator";
import type { ChatTurn } from "./voice-assistant";

export type AiEngineOptions = {
  language?: string;
  history?: ChatTurn[];
  screenContext?: string;
  imageDataUrl?: string;
  onDelta?: (fullText: string) => void;
  signal?: AbortSignal;
};

/** Uses the authenticated SSC Master AI Edge Function; model keys stay server-side. */
export function askSscMasterAi(question: string, options: AiEngineOptions = {}): Promise<string> {
  const cleanedQuestion = question.trim();
  if (!cleanedQuestion) throw new Error("question_required");

  return askAssistant(
    cleanedQuestion,
    options.screenContext ?? "",
    options.onDelta,
    { lang: options.language ?? "বাংলা", history: options.history, signal: options.signal },
    options.imageDataUrl,
  ).then((answer) => {
    const validation = validateAnswer(cleanedQuestion, answer);
    if ("reason" in validation) throw new Error(`assistant_${validation.reason}`);
    return validation.answer;
  });
}
