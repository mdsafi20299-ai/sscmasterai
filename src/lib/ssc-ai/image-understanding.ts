import { askSscMasterAi } from "./ai-engine";

export const MAX_SSC_AI_IMAGE_DATA_URL_LENGTH = 2_800_000;

export function validateSscAiImageDataUrl(imageDataUrl: string): boolean {
  return imageDataUrl.length <= MAX_SSC_AI_IMAGE_DATA_URL_LENGTH
    && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(imageDataUrl);
}

/** Sends a JPEG to the authenticated server-side vision model for interpretation. */
export function understandImage(
  imageDataUrl: string,
  question = "ছবিটিতে কী আছে? প্রাসঙ্গিক বিষয়গুলো পরিষ্কারভাবে বর্ণনা করো।",
  language = "বাংলা",
): Promise<string> {
  if (!validateSscAiImageDataUrl(imageDataUrl)) throw new Error("screen_image_invalid");
  return askSscMasterAi(question, { language, imageDataUrl });
}
