import { buildConversationHistoryContext, isChatHistoryEnabled, isHistoryRecallRequest } from "./history-retrieval.ts";

Deno.test("history context is requested only for explicit memory-recall language", () => {
  if (!isHistoryRecallRequest("আমার আগের Project-এর কথা মনে আছে?")) throw new Error("Bengali history recall should be detected");
  if (!isHistoryRecallRequest("What did we discuss in our last chat?")) throw new Error("English history recall should be detected");
  if (isHistoryRecallRequest("Explain the quadratic formula")) throw new Error("Unrelated questions must not trigger history retrieval");
});

Deno.test("account history preference disables future prior-chat retrieval", () => {
  if (isChatHistoryEnabled({ chatHistoryEnabled: false })) throw new Error("disabled chat history must not be retrieved");
  if (!isChatHistoryEnabled({ chatHistoryEnabled: true })) throw new Error("enabled chat history should remain available");
});

Deno.test("history excerpts exclude the current chat and stay bounded to available prior data", () => {
  const context = buildConversationHistoryContext(
    [
      { id: "current", title: "Current", updated_at: "2026-01-03T00:00:00Z" },
      { id: "old", title: "Project plan", updated_at: "2026-01-02T00:00:00Z" },
    ],
    [
      { thread_id: "current", role: "user", content: "current private text", created_at: "2026-01-03T00:00:00Z" },
      { thread_id: "old", role: "user", content: "We planned a science project", created_at: "2026-01-02T00:00:00Z" },
      { thread_id: "old", role: "assistant", content: "The topic was renewable energy", created_at: "2026-01-02T00:01:00Z" },
    ],
    "আগের Project-এর কথা মনে আছে?",
    "current",
  );
  if (!context.includes("renewable energy") || context.includes("current private text")) {
    throw new Error("history context must contain prior chat data but exclude the active chat");
  }
  if (context.length > 7000) throw new Error("history context exceeded its configured bound");
});