import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Archive, ArrowLeft, Bookmark, BookmarkCheck, CloudUpload, Download, Pin, RotateCcw, Star, Trash2, Pencil } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { deleteChatFromCloud, loadCloudChats, saveChatToCloud, updateCloudChatMetadata } from "@/lib/chatCloudHistory";
import { listChats, moveChatToDeleted, permanentlyDeleteChat, replaceChatSession, restoreChat, renameChat, toggleArchived, toggleFavorite, togglePinned, toggleSaved, exportChat, type ChatSession } from "@/lib/chatHistory";
import ChatHistoryLogo from "@/components/ChatHistoryLogo";

const ChatHistoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const sessionId = searchParams.get("session") || "";
  const [cloudChats, setCloudChats] = useState<ChatSession[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState(false);
  const [localRevision, setLocalRevision] = useState(0);
  const view = searchParams.get("view") || "all";

  useEffect(() => {
    const r = () => setLocalRevision((revision) => revision + 1);
    window.addEventListener("ssc-chats", r);
    return () => window.removeEventListener("ssc-chats", r);
  }, []);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setCloudChats([]);
      setCloudLoading(false);
      setCloudError(false);
      return () => { active = false; };
    }
    setCloudLoading(true);
    setCloudError(false);
    void loadCloudChats(user.id)
      .then((rows) => { if (active) setCloudChats(rows); })
      .catch(() => { if (active) { setCloudChats([]); setCloudError(true); } })
      .finally(() => { if (active) setCloudLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  const localChats = useMemo(() => listChats({ includeArchived: true, includeDeleted: true }), [localRevision]);
  const cloudIds = useMemo(() => new Set(cloudChats.map((chat) => chat.id)), [cloudChats]);
  const chats = useMemo(() => {
    const localOnly = localChats.filter((chat) => (!chat.ownerId || chat.ownerId === user?.id) && !cloudIds.has(chat.id));
    return [...cloudChats, ...localOnly].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [cloudChats, cloudIds, localChats, user?.id]);

  useEffect(() => {
    if (!user?.id || cloudIds.size === 0) return;
    const syncMetadata = () => {
      listChats({ includeArchived: true, includeDeleted: true })
        .filter((chat) => chat.ownerId === user.id && cloudIds.has(chat.id))
        .forEach((chat) => {
          void updateCloudChatMetadata(user.id, chat).catch(() => setCloudError(true));
        });
    };
    window.addEventListener("ssc-chats", syncMetadata);
    return () => window.removeEventListener("ssc-chats", syncMetadata);
  }, [cloudIds, user?.id]);

  const saveToAccount = async (chat: ChatSession) => {
    if (!user?.id) return;
    const imported = { ...chat, ownerId: user.id };
    try {
      await saveChatToCloud(user.id, imported);
      replaceChatSession(imported);
      setCloudChats((current) => [imported, ...current.filter((item) => item.id !== imported.id)]);
      toast({ title: "চ্যাট অ্যাকাউন্টে সেভ হয়েছে" });
    } catch {
      toast({ title: "চ্যাট সিঙ্ক হয়নি", description: "ইন্টারনেট যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
    }
  };

  const openChat = (chat: ChatSession) => {
    if (chat.ownerId === user?.id && cloudIds.has(chat.id)) replaceChatSession(chat);
    navigate(`/chat?session=${encodeURIComponent(chat.id)}`);
  };

  const permanentlyRemove = (chat: ChatSession) => {
    if (!window.confirm("Permanently remove this conversation?")) return;
    permanentlyDeleteChat(chat.id);
    if (user?.id && cloudIds.has(chat.id)) {
      void deleteChatFromCloud(user.id, chat.id)
        .then(() => setCloudChats((current) => current.filter((item) => item.id !== chat.id)))
        .catch(() => toast({ title: "ক্লাউড কপি মুছতে পারেনি", description: "আবার চেষ্টা করো।", variant: "destructive" }));
    }
  };

  const filterOptions = [
    ["all", "All"], ["recent", "Recent"], ["search", "Search"], ["pinned", "Pinned"],
    ["saved", "Saved"], ["archived", "Archived"], ["deleted", "Deleted"], ["favorites", "Favorites"],
  ] as const;
  const shown = useMemo(() => {
    let rows = chats;
    if (view === "deleted") rows = rows.filter((chat) => Boolean(chat.deletedAt));
    else if (view === "archived") rows = rows.filter((chat) => chat.archived && !chat.deletedAt);
    else {
      rows = rows.filter((chat) => !chat.archived && !chat.deletedAt);
      if (view === "pinned") rows = rows.filter((chat) => chat.pinned);
      if (view === "saved") rows = rows.filter((chat) => chat.saved);
      if (view === "favorites") rows = rows.filter((chat) => chat.favorite);
      if (view === "recent") rows = rows.slice(0, 10);
      if (view === "search" && query.trim()) {
        const term = query.trim().toLowerCase();
        rows = rows.filter((chat) => chat.title.toLowerCase().includes(term) || chat.messages.some((message) => message.content.toLowerCase().includes(term)));
      }
    }
    return rows;
  }, [chats, query, view]);

  const dateGroups = useMemo(() => {
    const groups = new Map<string, ChatSession[]>();
    shown.forEach((chat) => {
      const label = new Date(chat.updatedAt).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
      groups.set(label, [...(groups.get(label) ?? []), chat]);
    });
    return [...groups.entries()];
  }, [shown]);

  const setView = (nextView: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("view", nextView);
    setSearchParams(next);
  };
  const updateQuery = (value: string) => {
    setQuery(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("q", value);
    else next.delete("q");
    setSearchParams(next, { replace: true });
  };
  const heading = filterOptions.find(([key]) => key === view)?.[1] || "All";

  return (
    <AppLayout>
      <header className="header-dark px-4 pt-6 pb-5 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(sessionId ? `/chat?session=${encodeURIComponent(sessionId)}` : "/chat")} aria-label="Back to AI Chat" className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-lg font-black text-primary-foreground">{heading} Chats</h1>
          <p className="text-[11px] text-primary-foreground/80">{shown.length} conversations · {cloudLoading ? "syncing…" : cloudError ? "sync unavailable" : user ? "your account + this device" : "this device"}</p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-4 pt-4 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filterOptions.map(([key, label]) => (
            <Button key={key} size="sm" variant={view === key ? "default" : "outline"} onClick={() => setView(key)} className="shrink-0 h-8 px-3 text-xs">{label}</Button>
          ))}
        </div>
        {view === "search" && <Input value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Search chat titles and messages" aria-label="Search chats" />}
      </div>

      <div className="mx-auto w-full max-w-5xl px-4 py-4 divide-y divide-border">
        {shown.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-12">No conversations in this view.</p>
        )}
        {dateGroups.map(([date, group]) => (
          <section key={date} className="border-b border-border/70">
            <h2 className="py-2 text-[10px] font-bold text-muted-foreground">{date}</h2>
            {group.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-2 border-t border-border/50 py-3">
                <Button variant="ghost" disabled={Boolean(c.deletedAt)} onClick={() => openChat(c)} className="order-0 h-auto w-full min-w-0 justify-start px-1 py-2 text-left sm:w-auto sm:flex-1">
                  <ChatHistoryLogo className="h-9 w-9" />
                  <span className="min-w-0 text-left">
                    <span className="block truncate text-sm font-bold text-foreground">{c.title}</span>
                    <span className="block text-[10px] text-muted-foreground">{c.messages.length} messages · {new Date(c.updatedAt).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" })} · {cloudIds.has(c.id) ? "Account" : "This device"}</span>
                  </span>
                </Button>
                <div className="ml-auto flex flex-wrap items-center justify-end gap-0.5">
                  {view === "deleted" ? (
                    <>
                      <Button variant="ghost" size="icon" aria-label={`Restore ${c.title}`} title="Restore" onClick={() => restoreChat(c.id)}><RotateCcw className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${c.title} permanently`} title="Delete permanently" onClick={() => permanentlyRemove(c)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </>
                  ) : (
                    <>
                      {user && !cloudIds.has(c.id) && <Button variant="ghost" size="icon" aria-label={`Save ${c.title} to account`} title="Save to account" onClick={() => void saveToAccount(c)}><CloudUpload className="w-4 h-4" /></Button>}
                      <Button variant="ghost" size="icon" aria-label={`Rename ${c.title}`} title="Rename" onClick={() => { const name = window.prompt("চ্যাটের নতুন নাম", c.title); if (name?.trim()) renameChat(c.id, name); }}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={c.saved ? `Unsave ${c.title}` : `Save ${c.title}`} title="Save" onClick={() => toggleSaved(c.id)}>{c.saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}</Button>
                      <Button variant="ghost" size="icon" aria-label={c.pinned ? `Unpin ${c.title}` : `Pin ${c.title}`} title="Pin" onClick={() => togglePinned(c.id)}><Pin className={`w-4 h-4 ${c.pinned ? "text-primary" : "text-muted-foreground"}`} /></Button>
                      <Button variant="ghost" size="icon" aria-label={c.favorite ? `Unfavorite ${c.title}` : `Favorite ${c.title}`} title="Favorite" onClick={() => toggleFavorite(c.id)}><Star className={`w-4 h-4 ${c.favorite ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button>
                      <Button variant="ghost" size="icon" aria-label={c.archived ? `Unarchive ${c.title}` : `Archive ${c.title}`} title="Archive" onClick={() => toggleArchived(c.id)}><Archive className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Export ${c.title}`} title="Export as text" onClick={() => exportChat(c)}><Download className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Move ${c.title} to deleted`} title="Move to deleted" onClick={() => window.confirm("Move this conversation to Deleted Chats?") && moveChatToDeleted(c.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </AppLayout>
  );
};

export default ChatHistoryPage;
