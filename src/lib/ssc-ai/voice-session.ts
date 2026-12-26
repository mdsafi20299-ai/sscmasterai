import { callAuthenticatedFunction, readFunctionJson } from "./api-service";

export type VoiceSessionAction = "start" | "end";
export type VoiceSessionResult = Record<string, unknown> & { sessionId?: string };

export class VoiceSessionError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
    this.name = "VoiceSessionError";
  }
}

async function updateVoiceSession(action: VoiceSessionAction, sessionId: string): Promise<VoiceSessionResult> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(sessionId)) {
    throw new Error("invalid_session_id");
  }
  const response = await callAuthenticatedFunction("voice-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, sessionId }),
  });
  const result = await readFunctionJson(response);
  if (!response.ok) {
    const code = typeof result.error === "string" ? result.error : `voice_session_failed_${response.status}`;
    throw new VoiceSessionError(code, response.status);
  }
  return result;
}

export const startVoiceSession = (sessionId: string) => updateVoiceSession("start", sessionId);
export const endVoiceSession = (sessionId: string) => updateVoiceSession("end", sessionId);
