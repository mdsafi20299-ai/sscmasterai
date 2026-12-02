import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorker;

export type ChatTextAttachment = { name: string; text: string };
export const MAX_CHAT_TEXT_ATTACHMENT_BYTES = 2 * 1024 * 1024;
export const MAX_CHAT_ATTACHMENT_TEXT_LENGTH = 6000;

export const extractPdfText = async (file: File): Promise<string> => {
  if (file.size > MAX_CHAT_TEXT_ATTACHMENT_BYTES) throw new Error("attachment_too_large");

  const loadingTask = getDocument({ data: await file.arrayBuffer() });
  const document = await loadingTask.promise;
  try {
    const pages: string[] = [];
    let length = 0;
    for (let pageNumber = 1; pageNumber <= document.numPages && length < MAX_CHAT_ATTACHMENT_TEXT_LENGTH; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
        .filter(Boolean)
        .join(" ");
      pages.push(pageText);
      length += pageText.length;
    }
    const text = pages.join("\n").replace(/\s+/g, " ").trim().slice(0, MAX_CHAT_ATTACHMENT_TEXT_LENGTH);
    if (!text) throw new Error("pdf_has_no_selectable_text");
    return text;
  } finally {
    await document.destroy();
  }
};

export const formatChatAttachmentPrompt = (prompt: string, attachment: ChatTextAttachment | null): string => {
  const question = prompt.trim();
  if (!attachment) return question;
  const content = `[ফাইল: ${attachment.name}]\n${attachment.text}`;
  return question ? `${question}\n\n${content}` : content;
};