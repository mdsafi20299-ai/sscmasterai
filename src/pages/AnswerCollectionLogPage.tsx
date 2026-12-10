import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { listAnswerCollectionEvents, type AnswerCollectionKind } from "@/lib/answerCollection";

const KIND_LABEL: Record<AnswerCollectionKind, string> = { liked: "Like", saved: "Save", downloaded: "Download" };

const AnswerCollectionLogPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const events = useQuery({ queryKey: ["answer-collection-events"], queryFn: listAnswerCollectionEvents });
  const myName = (user?.user_metadata?.full_name as string | undefined) || user?.email || "তুমি";
  const actorName = (actorId: string | null) => actorId && actorId === user?.id ? `${myName} (তুমি)` : actorId ? "অন্য অ্যাকাউন্ট" : "সিস্টেম";

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-8 pb-5 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} aria-label="ফিরে যাও" className="w-9 h-9 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-primary-foreground">AI Collection লগ</h1>
          <p className="text-[11px] text-primary-foreground/80">কোন উত্তর কখন, কে জমা করেছে বা সরিয়েছে</p>
        </div>
      </div>
      <div className="px-4 py-4 space-y-2">
        {events.isLoading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
        {events.isError && <p className="py-12 text-center text-sm text-destructive">লগ লোড করা যায়নি। লগইন আছে কি না দেখে আবার চেষ্টা করো।</p>}
        {events.data?.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">এখনো কোনো লগ নেই।</p>}
        {events.data?.map((event) => (
          <div key={event.id} className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${event.action === "added" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
                {KIND_LABEL[event.kind] ?? event.kind} · {event.action === "added" ? "জমা" : "সরানো"}
              </span>
              <time className="text-[10px] text-muted-foreground">{new Date(event.created_at).toLocaleString("bn-BD")}</time>
            </div>
            <p className="mt-1 text-sm font-semibold text-foreground line-clamp-2">{event.title}</p>
            <p className="text-[10px] text-muted-foreground">
              করেছে: {actorName(event.actor_user_id)}{event.subject ? ` · ${event.subject}` : ""}{event.question_type ? ` · ${event.question_type}` : ""}
            </p>
          </div>
        ))}
      </div>
    </AppLayout>
  );
};

export default AnswerCollectionLogPage;
