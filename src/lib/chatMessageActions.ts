export type AssistantOutcomeStatus = "complete" | "partial" | "failed";

export type AssistantMessageActionState = {
  role: "assistant" | "user";
  content: string;
  outcomeStatus?: AssistantOutcomeStatus;
};

export function canShowAssistantResponseActions(message: AssistantMessageActionState) {
  return message.role === "assistant" &&
    message.content.trim().length > 0 &&
    (message.outcomeStatus === undefined || message.outcomeStatus === "complete");
}