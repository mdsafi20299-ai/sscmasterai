import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bookmark, Copy, Download, Heart, History, Loader2, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { downloadNote } from "@/lib/notes";
import {
  distinctValues,
  filterAndSortAnswers,
  listAnswerCollection,
  parseAnswerFilters,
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
  const filters = parseAnswerFilters(searchParams);
  const shown = useMemo(() => filterAndSortAnswers(items.data ?? [], filters), [items.data, filters.range, filters.type, filters.subject, filters.sort]);
  const types = useMemo(() => distinctValues((items.data ?? []).map((item) => item.question_type)), [items.data]);
  const subjects = useMemo(() => distinctValues((items.data ?? []).map((item) => item.subject)), [items.data]);
  const setFilter = (key: string, value: string) => setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value === "all" || (key === "sort" && value === "newest")) next.delete(key); else next.set(key, value);
    return next;
  }, { replace: true });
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
          <div className="flex-1">
            <h1 className="text-lg font-bold text-primary-foreground">AI Collection</h1>
            <p className="text-[11px] text-primary-foreground/80">তোমার Like, Save ও Download করা AI উত্তর</p>
          </div>
          <Link to="/profile/ai-collection/log" aria-label="AI Collection লগ" className="w-9 h-9 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
            <History className="w-5 h-5 text-primary-foreground" />
          </Link>
        </div>
        <div role="tablist" className="mt-4 grid grid-cols-3 gap-2">
          {TABS.map(({ kind: tabKind, label, icon: Icon }) => (
            <button key={tabKind} role="tab" aria-selected={tabKind === kind}
              onClick={() => setFilter("tab", tabKind)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${tabKind === kind ? "bg-primary-foreground text-primary" : "bg-primary-foreground/15 text-primary-foreground"}`}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="সময়" value={filters.range} onChange={(event) => setFilter("range", event.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground">
            <option value="all">সব সময়</option><option value="today">আজ</option><option value="7d">গত ৭ দিন</option><option value="30d">গত ৩০ দিন</option>
          </select>
          <select aria-label="সাজানো" value={filters.sort} onChange={(event) => setFilter("sort", event.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground">
            <option value="newest">নতুন আগে</option><option value="oldest">পুরনো আগে</option><option value="az">শিরোনাম A–Z</option>
          </select>
          <select aria-label="প্রশ্নের ধরন" value={filters.type} onChange={(event) => setFilter("type", event.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground">
            <option value="all">সব ধরন</option>{types.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select aria-label="বিষয়" value={filters.subject} onChange={(event) => setFilter("subject", event.target.value)} className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground">
            <option value="all">সব বিষয়</option>{subjects.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        {items.isLoading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
        {items.isError && <p className="py-12 text-center text-sm text-destructive">তালিকা লোড করা যায়নি। লগইন আছে কি না দেখে আবার চেষ্টা করো।</p>}
        {items.data?.length === 0 && (
          <div className="py-14 text-center text-muted-foreground">
            <tab.icon className="mx-auto mb-3 h-10 w-10 opacity-40" />
            <p className="text-sm">{tab.empty}</p>
          </div>
        )}
        {items.data && items.data.length > 0 && shown.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">এই ফিল্টারে কোনো উত্তর নেই।</p>}
        {shown.map((item) => (
          <article key={item.id} className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <button className="w-full text-left" onClick={() => setOpenId(openId === item.id ? null : item.id)}>
              <h2 className="text-sm font-bold text-foreground line-clamp-2">{item.title}</h2>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{item.subject || item.source || "AI Chat"}{item.question_type ? ` · ${item.question_type}` : ""} · {new Date(item.created_at).toLocaleString("bn-BD")}</p>
              {item.question && <p className="mt-1 text-[11px] text-foreground/80 line-clamp-2">প্রশ্ন: {item.question}</p>}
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
