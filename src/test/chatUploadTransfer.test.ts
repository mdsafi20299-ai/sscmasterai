import { beforeEach, describe, expect, it } from "vitest";
import { MAX_CHAT_FILE_BYTES, MAX_CHAT_IMAGE_BYTES, setPendingChatUpload, takePendingChatUpload, validateChatUpload } from "@/lib/chatUploadTransfer";

describe("AI Chat upload handoff", () => {
  beforeEach(() => {
    takePendingChatUpload();
  });

  it("keeps existing size limits for images and text files", () => {
    expect(validateChatUpload({ type: "image/jpeg", size: MAX_CHAT_IMAGE_BYTES, name: "photo.jpg" }, "image")).toEqual({ valid: true });
    expect(validateChatUpload({ type: "image/jpeg", size: MAX_CHAT_IMAGE_BYTES + 1, name: "photo.jpg" }, "image")).toEqual({ valid: false, reason: "too_large" });
    expect(validateChatUpload({ type: "text/plain", size: MAX_CHAT_FILE_BYTES, name: "notes.txt" }, "file")).toEqual({ valid: true });
  });

  it("rejects unsupported image and document types", () => {
    expect(validateChatUpload({ type: "application/pdf", size: 10, name: "scan.pdf" }, "image")).toEqual({ valid: false, reason: "unsupported_type" });
    expect(validateChatUpload({ type: "application/pdf", size: 10, name: "scan.pdf" }, "file")).toEqual({ valid: false, reason: "unsupported_type" });
  });

  it("consumes an in-memory upload exactly once", () => {
    const upload = { kind: "file" as const, text: "note text", name: "notes.txt" };
    setPendingChatUpload(upload);
    expect(takePendingChatUpload()).toEqual(upload);
    expect(takePendingChatUpload()).toBeNull();
  });
});