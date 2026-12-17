import { describe, expect, it } from "vitest";
import { GATEWAY_COOLDOWN_MS, isQuickQuestion, pickChatEngine, shouldSkipGateway } from "../../supabase/functions/_shared/fast-route";
import { ACTIVITY_SCREEN_LABELS, buildActivityContext } from "../../supabase/functions/_shared/activity-context";
import { ACTIVITY_SCREEN_IDS, ACTIVITY_SCREEN_NAMES, activityScreenForPath } from "@/lib/activityScreens";

const base = { selected: "detailed", fastest: "fast", premium: false, modelChosenByUser: false, voice: false, message: "বাংলাদেশের রাজধানী কী?", hasImages: false, deepMode: false };

describe("fast answer routing", () => {
  it("skips Lovable AI only while a recent credits refusal is fresh and the backup exists", () => {
    expect(shouldSkipGateway(1000, 1000 + GATEWAY_COOLDOWN_MS, true)).toBe(true);
    expect(shouldSkipGateway(1000 + GATEWAY_COOLDOWN_MS, 1000 + GATEWAY_COOLDOWN_MS, true)).toBe(false);
    expect(shouldSkipGateway(1000, 1000 + GATEWAY_COOLDOWN_MS, false)).toBe(false);
    expect(shouldSkipGateway(1000, 0, true)).toBe(false);
  });
  it("sends only an unpicked voice call to the fastest model", () => {
    expect(pickChatEngine({ ...base, voice: true })).toBe("fast");
    expect(pickChatEngine(base)).toBe("detailed");
  });
  it("always answers with the model the student picked, in voice calls too", () => {
    expect(pickChatEngine({ ...base, voice: true, modelChosenByUser: true })).toBe("detailed");
  });
  it("keeps the student's own model choice, Premium, photos and deep modes", () => {
    expect(pickChatEngine({ ...base, modelChosenByUser: true })).toBe("detailed");
    expect(pickChatEngine({ ...base, voice: true, premium: true })).toBe("detailed");
    expect(pickChatEngine({ ...base, voice: true, hasImages: true })).toBe("detailed");
    expect(pickChatEngine({ ...base, deepMode: true })).toBe("detailed");
    expect(pickChatEngine({ ...base, message: "এই অঙ্কটি ধাপে ধাপে সমাধান করো" })).toBe("detailed");
  });
  it("does not call long or explain-type questions quick", () => {
    expect(isQuickQuestion("সালোকসংশ্লেষণ ব্যাখ্যা করো")).toBe(false);
    expect(isQuickQuestion("ক".repeat(200))).toBe(false);
    expect(isQuickQuestion("H2O কী?")).toBe(true);
  });
});

describe("app activity memory", () => {
  it("gives every remembered screen a server label and a student-facing name", () => {
    for (const id of ACTIVITY_SCREEN_IDS) {
      expect(ACTIVITY_SCREEN_LABELS[id], id).toBeTruthy();
      expect(ACTIVITY_SCREEN_NAMES[id], id).toBeTruthy();
    }
  });
  it("never remembers private chats, profile, payments or Admin screens", () => {
    for (const path of ["/chat/temporary", "/chat/incognito", "/chat/memory", "/profile", "/subscription", "/coins", "/admin/users", "/"]) {
      expect(activityScreenForPath(path), path).toBeNull();
    }
    expect(activityScreenForPath("/chat")).toBe("ai-chat");
    expect(activityScreenForPath("/learning-lab/curriculum")).toBe("curriculum");
    expect(activityScreenForPath("/skills/web-development/learn")).toBe("skills");
  });
  it("tells the AI only known screens, most recent first", () => {
    const context = buildActivityContext([
      { screen_id: "exam", visits: 4 }, { screen_id: "made-up-screen", visits: 9 }, { screen_id: "all-books", visits: 2 },
    ]);
    expect(context).toContain("Exam practice (4×), Textbooks (2×)");
    expect(context).not.toContain("made-up-screen");
    expect(buildActivityContext([])).toBe("");
  });
});
