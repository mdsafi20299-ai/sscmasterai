/** Per-browser chat history: every conversation is saved & reloadable. */
export type StoredMsg = { role: "user" | "assistant"; content: string; image?: string };
export type ChatSession = {
  id: string;
  title: string;
  updatedAt: number;
  saved: boolean;
  messages: StoredMsg[];
};

const KEY = "ssc_chat_sessions_v1";
const MAX = 200;

export const listChats = (): ChatSession[] => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "[]") as ChatSession[];
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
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

export const getChat = (id: string) => listChats().find((c) => c.id === id) || null;

export const upsertChat = (id: string, messages: StoredMsg[]) => {
  if (!messages.length) return;
  const all = listChats();
  const firstUser = messages.find((m) => m.role === "user")?.content || "নতুন চ্যাট";
  const existing = all.find((c) => c.id === id);
  const next: ChatSession = {
    id,
    title: existing?.title || firstUser.replace(/\s+/g, " ").slice(0, 60),
    saved: existing?.saved ?? false,
    updatedAt: Date.now(),
    messages,
  };
  write([next, ...all.filter((c) => c.id !== id)]);
};

export const deleteChat = (id: string) => write(listChats().filter((c) => c.id !== id));

export const toggleSaved = (id: string) =>
  write(listChats().map((c) => (c.id === id ? { ...c, saved: !c.saved } : c)));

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
