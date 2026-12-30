import { callAuthenticatedFunction, readFunctionJson } from "@/lib/ssc-ai/api-service";

export async function createElevenLabsAgentSession(): Promise<string> {
  const response = await callAuthenticatedFunction("elevenlabs-agent-session", { method: "POST" });
  const result = await readFunctionJson(response);
  if (!response.ok) {
    const code = typeof result.error === "string" ? result.error : `elevenlabs_agent_failed_${response.status}`;
    throw new Error(code);
  }
  if (typeof result.signedUrl !== "string" || !result.signedUrl.startsWith("wss://")) {
    throw new Error("elevenlabs_invalid_session_response");
  }
  return result.signedUrl;
}
