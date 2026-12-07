export const isSafePaymentScreenshotPath = (path: unknown): path is string =>
  typeof path === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9]{10,13}\.(?:jpg|jpeg|png|webp|heic|heif|avif)$/i.test(path);

const SCREENSHOT_MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
};

export const createPrivatePaymentScreenshotResponse = (
  file: Blob,
  path: unknown,
  corsHeaders: Record<string, string> = {},
): Response | null => {
  if (!isSafePaymentScreenshotPath(path)) return null;
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  const imageType = SCREENSHOT_MIME_TYPES[extension];
  if (!imageType) return null;

  const headers = new Headers(corsHeaders);
  headers.set("Content-Type", "application/octet-stream");
  headers.set("X-Payment-Screenshot-Content-Type", imageType);
  headers.set("Access-Control-Expose-Headers", "X-Payment-Screenshot-Content-Type");
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Content-Disposition", "inline");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(file, { headers });
};