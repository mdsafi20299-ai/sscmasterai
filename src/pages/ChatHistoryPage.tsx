import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bookmark, BookmarkCheck, Download, Trash2, MessageSquare } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { listChats, deleteChat, toggleSaved, exportChat, type ChatSession } from "@/lib/chatHistory";

const ChatHistoryPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"all" | "saved">("all");
  const [chats, setChats] = useState<ChatSession[]>(listChats);

  useEffect(() => {
    const r = () => setChats(listChats());
    window.addEventListener("ssc-chats", r);
    return () => window.removeEventListener("ssc-chats", r);
  }, []);

  const shown = tab === "saved" ? chats.filter((c) => c.saved) : chats;

  return (
    <AppLayout>
      <div className="header-dark px-4 pt-6 pb-5 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} aria-label="Back" className="w-9 h-9 rounded-xl bg-primary-foreground/15 flex items-center justify-center text-primary-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-black text-primary-foreground">Chat History</h1>
          <p className="text-[11px] text-primary-foreground/80">{chats.length}টি চ্যাট সেভ আছে</p>
        </div>
      </div>

      <div className="px-4 mt-4 flex gap-2">
        {(["all", "saved"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-xl text-xs font-bold border ${tab === t ? "gradient-primary text-primary-foreground border-transparent" : "border-border text-foreground"}`}>
            {t === "all" ? "সব চ্যাট" : "Saved Chats"}
          </button>
        ))}
      </div>

      <div className="px-4 mt-4 space-y-2.5">
        {shown.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-12">এখনো কোনো চ্যাট নেই।</p>
        )}
        {shown.map((c) => (
          <div key={c.id} className="rounded-2xl border border-border bg-card p-3 flex items-center gap-3">
            <button onClick={() => navigate(`/chat?session=${c.id}`)} className="flex-1 min-w-0 flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">{c.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {c.messages.length}টি মেসেজ · {new Date(c.updatedAt).toLocaleString("bn-BD")}
                </p>
              </div>
            </button>
            <button onClick={() => toggleSaved(c.id)} aria-label="Save" className="p-1.5 text-primary">
              {c.saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
            <button onClick={() => exportChat(c)} aria-label="Export" className="p-1.5 text-foreground">
              <Download className="w-4 h-4" />
            </button>
            <button onClick={() => window.confirm("এই চ্যাট মুছে ফেলবে?") && deleteChat(c.id)} aria-label="Delete" className="p-1.5 text-destructive">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </AppLayout>
  );
};

export default ChatHistoryPage;
