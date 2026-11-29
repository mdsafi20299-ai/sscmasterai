export type AdminAiMessage = {
  role: "user" | "assistant";
  content: string;
  ts: number;
};

type HistoryStorage = Pick<Storage, "getItem" | "setItem">;

export const adminAiHistoryStorageKey = (userId: string) => `ssc_admin_ai_history:${userId}`;

const getStorage = (storage?: HistoryStorage): HistoryStorage | null => {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const isAdminAiMessage = (value: unknown): value is AdminAiMessage => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const message = value as Record<string, unknown>;
  return (message.role === "user" || message.role === "assistant")
    && typeof message.content === "string"
    && typeof message.ts === "number"
    && Number.isFinite(message.ts);
};

export const readAdminAiHistory = (userId: string, storage?: HistoryStorage): AdminAiMessage[] => {
  if (!userId.trim()) return [];
  const target = getStorage(storage);
  if (!target) return [];
  try {
    const raw = target.getItem(adminAiHistoryStorageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isAdminAiMessage) : [];
  } catch {
    return [];
  }
};

export const writeAdminAiHistory = (userId: string, messages: AdminAiMessage[], storage?: HistoryStorage) => {
  if (!userId.trim()) return;
  const target = getStorage(storage);
  if (!target) return;
  try {
    target.setItem(adminAiHistoryStorageKey(userId), JSON.stringify(messages));
  } catch {
    // Keep chat usable when browser storage is unavailable or full.
  }
};