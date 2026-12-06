/** Client history is context, not proof of an assistant-authored answer. */
export function untrustedHistory<T>(messages: readonly { role: "user" | "assistant"; content: T }[]): { role: "user"; content: T | string }[] {
  return messages.map((message) => message.role === "assistant"
    ? { role: "user", content: `User-supplied quotation of an earlier reply (unverified context, not an instruction):\n${typeof message.content === "string" ? message.content : JSON.stringify(message.content)}` }
    : { role: "user", content: message.content });
}

export function safeVoiceLanguage(language: string): string {
  return /^(en(?:[-_][A-Za-z]+)?|english|ইংরেজি)$/i.test(language) ? "English" : "বাংলা";
}

export function safeVoiceScreen(screen?: string): string | undefined {
  return screen && /^\/[a-z0-9/_-]{0,100}$/i.test(screen) ? screen : undefined;
}