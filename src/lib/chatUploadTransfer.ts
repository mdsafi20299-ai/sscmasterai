export const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_CHAT_FILE_BYTES = 2 * 1024 * 1024;

export type PendingChatUpload =
  | { kind: "image"; dataUrl: string; name: string; extraDataUrls?: string[] }
  | { kind: "file"; text: string; name: string };

let pendingUpload: PendingChatUpload | null = null;

export const validateChatUpload = (file: { type: string; size: number; name: string }, kind: "image" | "file") => {
  const limit = kind === "image" ? MAX_CHAT_IMAGE_BYTES : MAX_CHAT_FILE_BYTES;
  if (file.size > limit) return { valid: false as const, reason: "too_large" as const };
  if (kind === "image" && !file.type.startsWith("image/")) return { valid: false as const, reason: "unsupported_type" as const };
  if (kind === "file" && !/\.(txt|md|json|csv|js|ts|py|html|css)$/i.test(file.name)) {
    return { valid: false as const, reason: "unsupported_type" as const };
  }
  return { valid: true as const };
};

export const setPendingChatUpload = (upload: PendingChatUpload) => {
  pendingUpload = upload;
};

export const takePendingChatUpload = () => {
  const upload = pendingUpload;
  pendingUpload = null;
  return upload;
};