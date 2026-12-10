import { describe, expect, it } from "vitest";
import { OTHER, answerContentKey, answerTitle, filterAndSortAnswers, parseAnswerCollectionKind } from "@/lib/answerCollection";

describe("AI answer collection", () => {
  it("gives the same answer the same key so Like/Save never duplicates it", async () => {
    expect(await answerContentKey("উত্তর ৪")).toBe(await answerContentKey("  উত্তর ৪  "));
    expect(await answerContentKey("উত্তর ৪")).not.toBe(await answerContentKey("উত্তর ৫"));
  });
  it("uses the first answer line as the Profile title", () => {
    expect(answerTitle("\n## **নিউটনের সূত্র**\nবিস্তারিত")).toBe("নিউটনের সূত্র");
  });
  it("opens the Liked list for unknown tabs", () => {
    expect(parseAnswerCollectionKind("saved")).toBe("saved");
    expect(parseAnswerCollectionKind("other")).toBe("liked");
  });
});

describe("AI Collection filters and sorting", () => {
  const now = new Date("2026-12-10T12:00:00");
  const items = [
    { title: "খ উত্তর", created_at: "2026-12-10T09:00:00", question_type: "mcq", subject: "Physics" },
    { title: "ক উত্তর", created_at: "2026-12-05T09:00:00", question_type: "cq", subject: "Physics" },
    { title: "গ উত্তর", created_at: "2026-11-01T09:00:00", question_type: null, subject: null },
  ];
  const base = { range: "all", type: "all", subject: "all", sort: "newest" } as const;
  it("keeps only today's answers for the Today filter", () => {
    expect(filterAndSortAnswers(items, { ...base, range: "today" }, now).map((i) => i.title)).toEqual(["খ উত্তর"]);
  });
  it("keeps the last 7 days for the 7-day filter", () => {
    expect(filterAndSortAnswers(items, { ...base, range: "7d" }, now)).toHaveLength(2);
  });
  it("filters by question type and subject, counting missing values as other", () => {
    expect(filterAndSortAnswers(items, { ...base, type: "cq" }, now).map((i) => i.title)).toEqual(["ক উত্তর"]);
    expect(filterAndSortAnswers(items, { ...base, subject: OTHER }, now).map((i) => i.title)).toEqual(["গ উত্তর"]);
  });
  it("sorts oldest first and A–Z", () => {
    expect(filterAndSortAnswers(items, { ...base, sort: "oldest" }, now)[0].title).toBe("গ উত্তর");
    expect(filterAndSortAnswers(items, { ...base, sort: "az" }, now).map((i) => i.title)).toEqual(["ক উত্তর", "খ উত্তর", "গ উত্তর"]);
  });
});
