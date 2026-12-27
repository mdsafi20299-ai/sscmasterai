import { understandImage, validateSscAiImageDataUrl } from "./image-understanding";

/** Extracts visible text with the server-side vision model; uncertain text is marked, not guessed. */
export function extractTextFromImage(imageDataUrl: string, language = "বাংলা"): Promise<string> {
  if (!validateSscAiImageDataUrl(imageDataUrl)) throw new Error("screen_image_invalid");
  const prompt = [
    "ছবির মধ্যে দৃশ্যমান লেখা হুবহু লিখে দাও।",
    "নিজে থেকে অনুবাদ, উত্তর বা ব্যাখ্যা যোগ করবে না।",
    "কোনো অংশ পড়া না গেলে সেখানে [অস্পষ্ট] লিখবে।",
  ].join(" ");
  return understandImage(imageDataUrl, prompt, language);
}
