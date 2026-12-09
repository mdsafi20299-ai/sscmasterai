import { supabase } from "@/integrations/supabase/client";
import type { ChatSession, StoredMsg } from "@/lib/chatHistory";

const BUCKET = "chat-attachments";
const SIGNED_URL_SECONDS = 60 * 60;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const attachmentPath = (value: unknown) => {
  if (!Array.isArray(value)) return null;
  const attachment = value.find(isRecord);
  const path = attachment?.path;
  return typeof path === "string" ? path : null;
};

const uploadImage = async (userId: string, chatId: string, messageIndex: number, dataUrl: string) => {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) return null;
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const extension = blob.type.split("/")[1]?.split("+")[0]?.toLowerCase().replace(/[^a-z0-9]/g, "") || "img";
  const path = `${userId}/${chatId}/${messageIndex}-${hash}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    upsert: true,
  });
  if (error) throw error;
  return path;
};

const getSignedImageUrl = async (path: string, userId: string, chatId: string) => {
  if (!path.startsWith(`${userId}/${chatId}/`)) return null;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error) return null;
  return data.signedUrl;
};

export const saveChatToCloud = async (userId: string, chat: ChatSession) => {
  const { error: threadError } = await supabase.from("chat_threads").upsert({
    id: chat.id,
    user_id: userId,
    title: chat.title,
    saved: chat.saved,
    pinned: Boolean(chat.pinned),
    favorite: Boolean(chat.favorite),
    archived: Boolean(chat.archived),
    deleted_at: chat.deletedAt ? new Date(chat.deletedAt).toISOString() : null,
    updated_at: new Date(chat.updatedAt).toISOString(),
  });
  if (threadError) throw threadError;

  const rows = await Promise.all(chat.messages.map(async (message, index) => {
    let path = message.imagePath?.startsWith(`${userId}/${chat.id}/`) ? message.imagePath : null;
    if (!path && message.image?.startsWith("data:image/")) {
      path = await uploadImage(userId, chat.id, index, message.image);
    }
    return {
      user_id: userId,
      thread_id: chat.id,
      role: message.role,
      content: message.content,
      outcome_status: message.outcomeStatus ?? "complete",
      attachments: path ? [{ kind: "image", path }] : [],
    };
  }));

  const { error: deleteError } = await supabase
    .from("chat_messages")
    .delete()
    .eq("thread_id", chat.id)
    .eq("user_id", userId);
  if (deleteError) throw deleteError;
  if (rows.length) {
    const { error: insertError } = await supabase.from("chat_messages").insert(rows);
    if (insertError) throw insertError;
  }
};

export const updateCloudChatMetadata = async (userId: string, chat: ChatSession) => {
  const { error } = await supabase.from("chat_threads").update({
    title: chat.title,
    saved: chat.saved,
    pinned: Boolean(chat.pinned),
    favorite: Boolean(chat.favorite),
    archived: Boolean(chat.archived),
    deleted_at: chat.deletedAt ? new Date(chat.deletedAt).toISOString() : null,
    updated_at: new Date(chat.updatedAt).toISOString(),
  }).eq("id", chat.id).eq("user_id", userId);
  if (error) throw error;
};

export const deleteChatFromCloud = async (userId: string, chatId: string) => {
  const { error } = await supabase.from("chat_threads").delete().eq("id", chatId).eq("user_id", userId);
  if (error) throw error;
  const { data: files } = await supabase.storage.from(BUCKET).list(`${userId}/${chatId}`, { limit: 1000 });
  if (files?.length) {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove(files.map((file) => `${userId}/${chatId}/${file.name}`));
    if (storageError) throw storageError;
  }
};

type CloudThread = {
  id: string;
  title: string;
  saved: boolean;
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  deleted_at: string | null;
  updated_at: string;
};

const hydrateCloudThreads = async (userId: string, threads: CloudThread[]): Promise<ChatSession[]> => {
  if (!threads.length) return [];
  const threadIds = threads.map((thread) => thread.id);
  const { data: rows, error: messageError } = await supabase
    .from("chat_messages")
    .select("thread_id,role,content,attachments,outcome_status,created_at")
    .eq("user_id", userId)
    .in("thread_id", threadIds)
    .order("created_at", { ascending: true });
  if (messageError) throw messageError;

  const rowsByThread = new Map<string, typeof rows>();
  for (const row of rows ?? []) {
    const list = rowsByThread.get(row.thread_id) ?? [];
    list.push(row);
    rowsByThread.set(row.thread_id, list);
  }

  return Promise.all(threads.map(async (thread) => {
    const storedMessages = rowsByThread.get(thread.id) ?? [];
    const messages = await Promise.all(storedMessages.map(async (row): Promise<StoredMsg> => {
      const path = attachmentPath(row.attachments);
      const image = path ? await getSignedImageUrl(path, userId, thread.id) : null;
      return {
        role: row.role === "assistant" ? "assistant" : "user",
        content: row.content,
        outcomeStatus: row.outcome_status === "failed" || row.outcome_status === "partial" ? row.outcome_status : "complete",
        ...(image && path ? { image, imagePath: path } : {}),
      };
    }));
    return {
      id: thread.id,
      ownerId: userId,
      title: thread.title,
      updatedAt: new Date(thread.updated_at).getTime(),
      saved: thread.saved,
      pinned: thread.pinned,
      favorite: thread.favorite,
      archived: thread.archived,
      deletedAt: thread.deleted_at ? new Date(thread.deleted_at).getTime() : undefined,
      messages,
    };
  }));
};

export const loadCloudChats = async (userId: string): Promise<ChatSession[]> => {
  const { data: threads, error } = await supabase
    .from("chat_threads")
    .select("id,title,saved,pinned,favorite,archived,deleted_at,updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return hydrateCloudThreads(userId, threads ?? []);
};

export const loadCloudChat = async (userId: string, chatId: string): Promise<ChatSession | null> => {
  const { data: thread, error } = await supabase
    .from("chat_threads")
    .select("id,title,saved,pinned,favorite,archived,deleted_at,updated_at")
    .eq("user_id", userId)
    .eq("id", chatId)
    .maybeSingle();
  if (error) throw error;
  if (!thread) return null;
  const [chat] = await hydrateCloudThreads(userId, [thread]);
  return chat ?? null;
};