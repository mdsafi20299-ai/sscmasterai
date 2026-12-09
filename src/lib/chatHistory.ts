/** Local chat cache; account-owned threads are also stored in Lovable Cloud. */
import type { AssistantOutcomeStatus } from "@/lib/chatMessageActions";

export type StoredMsg = { role: "user" | "assistant"; content: string; image?: string; imagePath?: string; outcomeStatus?: AssistantOutcomeStatus };
export type ChatSession = {
  id: string;
  title: string;
  updatedAt: number;
  ownerId?: string;
  saved: boolean;
  pinned?: boolean;
  favorite?: boolean;
  archived?: boolean;
  deletedAt?: number;
  messages: StoredMsg[];
};

export type ChatListOptions = { includeArchived?: boolean; includeDeleted?: boolean };

const KEY = "ssc_chat_sessions_v1";
const MAX = 200;
const cacheMessages = (messages: StoredMsg[]) => messages.map((message) =>
  message.imagePath ? { ...message, image: undefined } : message,
);

export const buildChatTitle = (messages: StoredMsg[]) => {
  const firstUserMessage = messages.find((message) => message.role === "user")?.content || "নতুন চ্যাট";
  const text = firstUserMessage.replace(/\s+/gu, " ").trim();
  const lower = text.toLocaleLowerCase("bn-BD");
  if (/(math|mathematics|গণিত|অংক)/iu.test(lower)) return "SSC Mathematics Help";
  if (/(grammar|ইংরেজি|english)/iu.test(lower)) return "English Grammar";
  if (/(programming|code|coding|প্রোগ্রামিং|কোড)/iu.test(lower)) return "Programming Discussion";
  if (/(science|বিজ্ঞান)/iu.test(lower)) return "SSC Science Help";
  const firstSentence = text.split(/[.!?।\n]/u)[0]?.trim() || text;
  if (firstSentence.length <= 60) return firstSentence;
  return `${firstSentence.slice(0, 57).replace(/\s+\S*$/u, "").trim()}…`;
};

export const listChats = (options: ChatListOptions = {}): ChatSession[] => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "[]") as ChatSession[];
    return all
      .filter((chat) => options.includeDeleted || !chat.deletedAt)
      .filter((chat) => options.includeArchived || !chat.archived)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
};

const write = (all: ChatSession[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all.slice(0, MAX)));
  } catch {
    // quota exceeded → drop images and retry
    const slim = all.slice(0, MAX).map((c) => ({ ...c, messages: c.messages.map(({ image, ...m }) => m) }));
    localStorage.setItem(KEY, JSON.stringify(slim));
  }
  window.dispatchEvent(new Event("ssc-chats"));
};

export const getChat = (id: string) => listChats({ includeArchived: true }).find((c) => c.id === id) || null;

export const replaceChatSession = (chat: ChatSession) => {
  const all = listChats({ includeArchived: true, includeDeleted: true });
  write([{ ...chat, messages: cacheMessages(chat.messages) }, ...all.filter((item) => item.id !== chat.id)]);
};

const updateChat = (id: string, update: (chat: ChatSession) => ChatSession) => {
  const all = listChats({ includeArchived: true, includeDeleted: true });
  const updated = all.map((chat) => chat.id === id ? update(chat) : chat);
  if (updated.some((chat, index) => chat !== all[index])) write(updated);
};

export const upsertChat = (id: string, messages: StoredMsg[], ownerId?: string) => {
  if (!messages.length) return;
  const all = listChats({ includeArchived: true, includeDeleted: true });
  const existing = all.find((c) => c.id === id);
  const next: ChatSession = {
    id,
    title: existing?.title || buildChatTitle(messages),
    ownerId: ownerId ?? existing?.ownerId,
    saved: existing?.saved ?? false,
    updatedAt: Date.now(),
    messages: cacheMessages(messages),
  };
  write([next, ...all.filter((c) => c.id !== id)]);
};

export const deleteChat = (id: string) => write(listChats({ includeArchived: true, includeDeleted: true }).filter((c) => c.id !== id));

export const toggleSaved = (id: string) => updateChat(id, (chat) => ({ ...chat, saved: !chat.saved }));
export const togglePinned = (id: string) => updateChat(id, (chat) => ({ ...chat, pinned: !chat.pinned }));
export const toggleFavorite = (id: string) => updateChat(id, (chat) => ({ ...chat, favorite: !chat.favorite }));
export const toggleArchived = (id: string) => updateChat(id, (chat) => ({ ...chat, archived: !chat.archived }));
export const moveChatToDeleted = (id: string) => updateChat(id, (chat) => ({ ...chat, deletedAt: Date.now() }));
export const restoreChat = (id: string) => updateChat(id, (chat) => ({ ...chat, deletedAt: undefined, archived: false }));
export const renameChat = (id: string, title: string) => {
  const nextTitle = title.trim();
  if (nextTitle) updateChat(id, (chat) => ({ ...chat, title: nextTitle }));
};

export const duplicateChat = (id: string) => {
  const original = getChat(id);
  if (!original) return null;
  const copy: ChatSession = {
    ...original,
    id: crypto.randomUUID(),
    title: `${original.title} (copy)`,
    updatedAt: Date.now(),
    saved: false,
    pinned: false,
    favorite: false,
    archived: false,
    deletedAt: undefined,
    messages: original.messages.map((message) => ({ ...message })),
  };
  write([copy, ...listChats({ includeArchived: true, includeDeleted: true }).filter((chat) => chat.id !== copy.id)]);
  return copy;
};

export const permanentlyDeleteChat = (id: string) => {
  const all = listChats({ includeArchived: true, includeDeleted: true });
  write(all.filter((chat) => chat.id !== id));
};

export const exportChat = (c: ChatSession) => {
  const body = `# ${c.title}\n${new Date(c.updatedAt).toLocaleString("bn-BD")}\n\n` +
    c.messages.map((m) => `${m.role === "user" ? "🧑 আপনি" : "🤖 SSC Master AI"}:\n${m.content}`).join("\n\n---\n\n");
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${c.title.replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 40) || "chat"}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
