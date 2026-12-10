/** Most photos a student can attach to one chat question. */
export const MAX_CHAT_IMAGES = 10;

/** Adds newly picked photos after the ones already attached, never exceeding the limit. */
export function mergeChatImages(current: string[], picked: string[], max = MAX_CHAT_IMAGES): { images: string[]; dropped: number } {
  const room = Math.max(0, max - current.length);
  return { images: [...current, ...picked.slice(0, room)], dropped: Math.max(0, picked.length - room) };
}

/** All photos on a message: the first stays in `image`, the rest in `extraImages`. */
export function messageImages(message: { image?: string; extraImages?: string[] }): string[] {
  return [message.image, ...(message.extraImages ?? [])].filter((value): value is string => Boolean(value));
}

/** Shrinks a photo so ten of them stay within one request. */
export async function shrinkImageFile(file: File, maxSide = 1280, quality = 0.82): Promise<string> {
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("image_unreadable"));
    el.src = source;
  });
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return source;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
