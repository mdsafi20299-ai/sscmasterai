import { beforeEach, describe, expect, it } from "vitest";
import { getChat, replaceChatSession, upsertChat } from "@/lib/chatHistory";

describe("private chat attachment cache", () => {
  beforeEach(() => localStorage.clear());

  it("keeps a private image path but not its temporary signed URL in the browser cache", () => {
    replaceChatSession({
      id: "00000000-0000-4000-8000-000000000001",
      ownerId: "00000000-0000-4000-8000-000000000002",
      title: "Private image chat",
      updatedAt: 1,
      saved: false,
      messages: [{
        role: "user",
        content: "Question with image",
        image: "https://example.test/private-image?signature=temporary",
        imagePath: "00000000-0000-4000-8000-000000000002/00000000-0000-4000-8000-000000000001/image.png",
      }],
    });

    const stored = getChat("00000000-0000-4000-8000-000000000001");
    expect(stored?.messages[0]?.image).toBeUndefined();
    expect(stored?.messages[0]?.imagePath).toContain("image.png");
  });

  it("does not cache a refreshed signed URL when syncing a cloud image message", () => {
    const id = "00000000-0000-4000-8000-000000000003";
    const ownerId = "00000000-0000-4000-8000-000000000004";
    upsertChat(id, [{
      role: "user",
      content: "Image message",
      image: "https://example.test/image?signature=rotating",
      imagePath: `${ownerId}/${id}/image.png`,
    }], ownerId);

    expect(getChat(id)?.messages[0]?.image).toBeUndefined();
    expect(getChat(id)?.messages[0]?.imagePath).toBe(`${ownerId}/${id}/image.png`);
  });
});