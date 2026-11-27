import { beforeEach, describe, expect, it } from "vitest";
import { getUnreadNotifications, type Notif } from "@/lib/notifications";

const rows: Notif[] = [
  { id: "old", title: "Older update", body: null, created_at: new Date(1_000).toISOString() },
  { id: "new", title: "New update", body: null, created_at: new Date(3_000).toISOString() },
];

describe("unread notification filter", () => {
  beforeEach(() => localStorage.clear());

  it("returns only notifications newer than the last-seen timestamp", () => {
    localStorage.setItem("ssc_notif_seen_at", "2000");
    expect(getUnreadNotifications(rows).map((notification) => notification.id)).toEqual(["new"]);
  });
});