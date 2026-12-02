import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CHAT_COMMAND_DESTINATIONS, getChatCommandCategory, getChatCommandCategoryPath, getChatCommandDestinationPath, shouldShowChatCatalogItem } from "@/components/ChatCommandMenu";

const actionLabel = (type: string) => {
  if (type === "prompt") return "AI task";
  if (type === "navigate") return "Open page";
  if (type === "upload") return "Add a file";
  if (type === "toggle") return "Chat setting";
  if (type === "chat-operation") return "Chat action";
  if (type === "toast") return "Status page";
  return "Tool";
};

const ChatCommandCategoryPage = () => {
  const { groupId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const category = getChatCommandCategory(groupId);
  const sessionId = searchParams.get("session") || undefined;
  const backToChat = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (typeof historyState?.idx === "number" && historyState.idx > 0) navigate(-1);
    else navigate(sessionId ? `/chat?session=${encodeURIComponent(sessionId)}` : "/chat");
  };
  const items = useMemo(() => CHAT_COMMAND_DESTINATIONS.filter((entry) =>
    entry.groupId === groupId && !entry.shortcut && shouldShowChatCatalogItem(entry.item)
      && (!query.trim() || entry.item.label.toLowerCase().includes(query.trim().toLowerCase())),
  ), [groupId, query]);

  if (!category) {
    return (
      <AppLayout>
        <div className="px-5 py-10 text-center">
          <h1 className="text-base font-bold text-foreground">Category not found</h1>
          <Button className="mt-4" onClick={backToChat}>Back to chat</Button>
        </div>
      </AppLayout>
    );
  }

  const Icon = category.group.icon;

  return (
    <AppLayout>
      <header className="header-dark px-5 pt-6 pb-6">
        <Button variant="ghost" size="sm" onClick={backToChat} className="h-8 px-2 mb-3 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="w-4 h-4 mr-1" /> AI Chat
        </Button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary-foreground/10 flex items-center justify-center"><Icon className="w-5 h-5 text-primary-foreground" /></div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-primary-foreground">{category.group.label}</h1>
            <p className="text-xs text-primary-foreground/75">{category.group.items.filter(shouldShowChatCatalogItem).length} menu destinations</p>
          </div>
        </div>
      </header>

      <main className="px-4 py-4 space-y-3 pb-24">
        <label className="flex items-center gap-2 border border-border bg-card px-3 h-10 rounded-md">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${category.group.label}`} className="border-0 shadow-none px-0 h-8 focus-visible:ring-0" />
        </label>

        <div className="divide-y divide-border border-y border-border">
          {items.map((entry) => (
            <Button key={entry.id} variant="ghost" onClick={() => navigate(getChatCommandDestinationPath(entry, sessionId))} className="w-full h-auto min-h-14 justify-start rounded-none px-2 py-2.5 text-left">
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-foreground whitespace-normal">{entry.item.label}</span>
                <span className="block mt-0.5 text-[11px] text-muted-foreground">{actionLabel(entry.item.action.type)}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
            </Button>
          ))}
          {items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No matching menu destinations.</p>}
        </div>
      </main>
    </AppLayout>
  );
};

export default ChatCommandCategoryPage;