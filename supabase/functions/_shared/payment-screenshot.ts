export const isSafePaymentScreenshotPath = (path: unknown): path is string =>
  typeof path === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9]{10,13}\.(?:jpg|jpeg|png|webp|heic|heif|avif)$/i.test(path);