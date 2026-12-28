import type { ChatSession } from "@/lib/chatHistory";

const STOP = new Set(["the","and","that","this","with","from","what","when","where","have","been","were","your","about","আগের","আমার","তুমি","তোমার","আমরা","করেছিলাম","করেছি","কী","কি","একটা","এবং","জন্য","থেকে","সেই","করে","ছিল","ছিলাম","এখন","এই","ওই"]);
const SENSITIVE = /(?:password|passcode|\botp\b|api[\s_-]*key|access[\s_-]*token|private[\s_-]*key|পাসওয়ার্ড|ওটিপি|গোপন কোড)/iu;

const tokens = (value: string) => (value.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter((word) => !STOP.has(word));

export function buildChatRecallContext(query: string, chats: ChatSession[], currentChatId?: string, limit = 5): string {
  const terms = [...new Set(tokens(query))];
  if (!terms.length) return "";
  const candidates = chats
    .filter((chat) => chat.id !== currentChatId && !chat.archived && !chat.deletedAt)
    .flatMap((chat) => {
      const userMessages = chat.messages.filter((message) => message.role === "user" && !SENSITIVE.test(message.content));
      const assistantMessages = chat.messages.filter((message) => message.role === "assistant" && !SENSITIVE.test(message.content));
      const searchable = [chat.title, ...userMessages.map((message) => message.content)].join(" ");
      const score = terms.reduce((sum, term) => sum + (searchable.toLocaleLowerCase().includes(term) ? 1 : 0), 0);
      if (!score) return [];
      const lastUser = userMessages.at(-1)?.content ?? "";
      const lastAnswer = assistantMessages.at(-1)?.content ?? "";
      return [{ title: chat.title, score, updatedAt: chat.updatedAt, user: lastUser.slice(0, 360), answer: lastAnswer.slice(0, 520) }];
    })
    .sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt)
    .slice(0, Math.max(1, Math.min(8, limit)));
  if (!candidates.length) return "";
  return [
    "ব্যবহারকারীর আগের স্বাভাবিক Chat History থেকে প্রাসঙ্গিক কথোপকথন পাওয়া গেছে। এটি সহায়ক প্রেক্ষাপট; বর্তমান প্রশ্নের সঙ্গে না মিললে জোর করে ব্যবহার করবে না।",
    ...candidates.map((item, index) => `${index + 1}. চ্যাট: ${item.title}\nআগের প্রশ্ন: ${item.user}\nআগের উত্তর: ${item.answer}`),
    "আগের কাজ সত্যিই পাওয়া গেলে সংক্ষেপে বলবে যে আগে আলোচনা/কাজটি হয়েছিল; না পাওয়া গেলে অনুমান করবে না।",
  ].join("\n\n");
}
