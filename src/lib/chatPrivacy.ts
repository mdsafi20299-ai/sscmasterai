export type ChatPrivacyMode = "normal" | "temporary" | "incognito";

export const resolveChatPrivacyMode = (mode: string | null): ChatPrivacyMode =>
  mode === "temporary" || mode === "incognito" ? mode : "normal";

export const shouldPersistChatSession = (mode: ChatPrivacyMode, historyEnabled: boolean) =>
  mode === "normal" && historyEnabled;