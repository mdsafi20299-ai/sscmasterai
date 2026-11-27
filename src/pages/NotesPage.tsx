import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Trash2, FileText, Plus } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { listNotes, deleteNote, downloadNote, saveNote, type Note } from "@/lib/notes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const NotesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const view = searchParams.get("view") || "all";

  const refresh = () => setNotes(listNotes());
  useEffect(() => { refresh(); }, []);

  const add = () => {
    if (!title.trim() || !content.trim()) return;
    saveNote({ title: title.trim(), content: content.trim(), source: "Manual" });
    setTitle(""); setContent(""); setOpen(false); refresh();
    toast({ title: "✅ নোট সেভ হয়েছে" });
  };

  const shown = view === "saved-messages"
    ? notes.filter((note) => (note.source || "").toLowerCase().includes("ai chat"))
    : view === "saved-prompts"
      ? notes.filter((note) => (note.source || "").toLowerCase().includes("prompt"))
      : notes;
  const heading = view === "saved-messages" ? "Saved messages" : view === "saved-prompts" ? "Saved prompts" : "My notes";

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-8 pb-6 rounded-b-3xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">📝 {heading}</h1>
            <p className="text-[10px] text-primary-foreground/80">{shown.length} items saved in this browser</p>
          </div>
        </div>
        <button onClick={() => setOpen(true)} className="w-10 h-10 rounded-xl bg-primary-foreground/20 flex items-center justify-center active:scale-95">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      <div className="px-4 py-4 space-y-3 overflow-y-auto" style={{ maxHeight: "calc(100vh - 200px)" }}>
        {shown.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No {heading.toLowerCase()} yet</p>
            <p className="text-[11px] mt-1">Save a chat message or add a note to see it here.</p>
          </div>
        )}
        {shown.map((n) => (
          <div key={n.id} className="rainbow-border bg-card rounded-2xl p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground truncate">{n.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {n.source && <span className="mr-2">📚 {n.source}</span>}
                  {new Date(n.createdAt).toLocaleString("bn-BD")}
                </p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => { downloadNote(n); toast({ title: "⬇️ ডাউনলোড শুরু হয়েছে" }); }}
                  className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </button>
                <button onClick={() => { deleteNote(n.id); refresh(); }}
                  className="w-8 h-8 rounded-lg bg-destructive/15 text-destructive flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-xs text-foreground/80 mt-2 whitespace-pre-wrap line-clamp-6">{n.content}</p>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>নতুন নোট</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="শিরোনাম" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea placeholder="নোটের বিস্তারিত..." rows={6} value={content} onChange={(e) => setContent(e.target.value)} />
            <Button onClick={add} className="w-full gradient-primary text-primary-foreground">সেভ করো</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default NotesPage;
