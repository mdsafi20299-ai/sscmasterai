import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bookmark, Copy, Download, Heart, Loader2, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { downloadNote } from "@/lib/notes";
import {
  listAnswerCollection,
  parseAnswerCollectionKind,
  removeAnswerCollectionItem,
  type AnswerCollectionItem,
  type AnswerCollectionKind,
} from "@/lib/answerCollection";

const TABS: Array<{ kind: AnswerCollectionKind; label: string; icon: typeof Heart; empty: string }> = [
  { kind: "liked", label: "Like", icon: Heart, empty: "AI উত্তরে ♥ চাপলে এখানে জমা হবে।" },
  { kind: "saved", label: "Save", icon: Bookmark, empty: "AI উত্তরে Save চাপলে এখানে জমা হবে।" },
  { kind: "downloaded", label: "Download", icon: Download, empty: "AI উত্তর Download করলে এখানে জমা হবে।" },
];

const AnswerCollectionPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const kind = parseAnswerCollectionKind(searchParams.get("tab"));
  const [openId, setOpenId] = useState<string | null>(null);
  const tab = useMemo(() => TABS.find((entry) => entry.kind === kind) ?? TABS[0], [kind]);

  const items = useQuery({ queryKey: ["answer-collection", kind], queryFn: () => listAnswerCollection(kind) });
  const remove = useMutation({
    mutationFn: removeAnswerCollectionItem,
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["answer-collection", kind] }); toast({ title: "তালিকা থেকে সরানো হয়েছে" }); },
    onError: () => toast({ title: "সরানো যায়নি", description: "পরে আবার চেষ্টা করো।", variant: "destructive" }),
  });

  const copy = async (item: AnswerCollectionItem) => {
    try { await navigator.clipboard.writeText(item.content); toast({ title: "📋 কপি হয়েছে" }); }
    catch { toast({ title: "কপি করা যায়নি", variant: "destructive" }); }
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-8 pb-5 rounded-b-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="ফিরে যাও" className="w-9 h-9 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">AI Collection</h1>
            <p className="text-[11px] text-primary-foreground/80">তোমার Like, Save ও Download করা AI উত্তর</p>
          </div>
        </div>
        <div role="tablist" className="mt-4 grid grid-cols-3 gap-2">
          {TABS.map(({ kind: tabKind, label, icon: Icon }) => (
            <button key={tabKind} role="tab" aria-selected={tabKind === kind}
              onClick={() => setSearchParams({ tab: tabKind }, { replace: true })}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${tabKind === kind ? "bg-primary-foreground text-primary" : "bg-primary-foreground/15 text-primary-foreground"}`}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {items.isLoading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
        {items.isError && <p className="py-12 text-center text-sm text-destructive">তালিকা লোড করা যায়নি। লগইন আছে কি না দেখে আবার চেষ্টা করো।</p>}
        {items.data?.length === 0 && (
          <div className="py-14 text-center text-muted-foreground">
            <tab.icon className="mx-auto mb-3 h-10 w-10 opacity-40" />
            <p className="text-sm">{tab.empty}</p>
          </div>
        )}
        {items.data?.map((item) => (
          <article key={item.id} className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <button className="w-full text-left" onClick={() => setOpenId(openId === item.id ? null : item.id)}>
              <h2 className="text-sm font-bold text-foreground line-clamp-2">{item.title}</h2>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{item.source || "AI Chat"} · {new Date(item.created_at).toLocaleString("bn-BD")}</p>
            </button>
            {openId === item.id
              ? <SafeMarkdown className="mt-2 text-sm text-foreground">{item.content}</SafeMarkdown>
              : <p className="mt-2 text-xs text-muted-foreground line-clamp-3">{item.content}</p>}
            <div className="mt-2 flex items-center gap-1.5">
              <Button type="button" size="icon-sm" variant="secondary" aria-label="কপি করো" className="h-7 w-7 rounded-full p-0" onClick={() => void copy(item)}><Copy className="h-3.5 w-3.5" /></Button>
              <Button type="button" size="icon-sm" variant="secondary" aria-label="ডাউনলোড করো" className="h-7 w-7 rounded-full p-0"
                onClick={() => downloadNote({ id: item.id, title: item.title, content: item.content, source: item.source ?? undefined, createdAt: new Date(item.created_at).getTime() })}><Download className="h-3.5 w-3.5" /></Button>
              <Button type="button" size="icon-sm" variant="secondary" aria-label="তালিকা থেকে সরাও" className="ml-auto h-7 w-7 rounded-full p-0 text-destructive"
                disabled={remove.isPending} onClick={() => remove.mutate(item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </article>
        ))}
      </div>
    </AppLayout>
  );
};

export default AnswerCollectionPage;
