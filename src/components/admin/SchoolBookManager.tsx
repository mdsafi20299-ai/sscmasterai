import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SchoolBook } from "@/hooks/useSchoolLibrary";
import { schoolBookDraftSchema } from "@/lib/schoolLibraryManagement";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

type Props = { book?: SchoolBook; onSaved: (id: string) => void };
export default function SchoolBookManager({ book, onSaved }: Props) {
  const client = useQueryClient(); const { toast } = useToast();
  const [title, setTitle] = useState(book?.title ?? "");
  const [classes, setClasses] = useState(book?.classes.join(",") ?? "6");
  const [educationType, setEducationType] = useState<"school" | "madrasa">(book?.education_type === "madrasa" ? "madrasa" : "school");
  const [edition, setEdition] = useState(book?.edition ?? 2026);
  const [source, setSource] = useState(book?.source_url ?? "");
  const [readUrl, setReadUrl] = useState(book?.read_url ?? "");
  const [verified, setVerified] = useState(false); const [published, setPublished] = useState(book?.published ?? false);
  const save = useMutation({ mutationFn: async () => {
    const draft = schoolBookDraftSchema.parse({ id: book?.id ?? `nctb-custom-${crypto.randomUUID()}`, title, classes: classes.split(",").map(Number), educationType, edition, source, readUrl, verified, published });
    const { data, error } = await supabase.rpc("admin_upsert_school_book", { _id: draft.id, _title: draft.title, _classes: [...new Set(draft.classes)].sort((a,b) => a-b), _education_type: draft.educationType, _edition: draft.edition, _source: draft.source, _read_url: draft.readUrl || null, _published: draft.published, _verified: draft.verified });
    if (error) throw error; return data;
  }, onSuccess: async (id) => { await client.invalidateQueries(); toast({ title: "বই সংরক্ষিত" }); onSaved(id); }, onError: (error) => toast({ title: "বই সংরক্ষণ হয়নি", description: error.message, variant: "destructive" }) });
  return <form className="space-y-3 rounded-xl border border-border bg-card p-4" onSubmit={(event) => { event.preventDefault(); save.mutate(); }} aria-label="বই যোগ ও সংশোধন">
    <h3 className="font-bold">{book ? "বই সংশোধন" : "নতুন সরকারি বই যোগ"}</h3>
    <Input aria-label="সরকারি বইয়ের নাম" placeholder="সরকারি বইয়ের নাম" value={title} onChange={(e) => { setTitle(e.target.value); setVerified(false); }} required />
    <div className="grid gap-3 sm:grid-cols-3"><Input aria-label="বইয়ের ক্লাস" placeholder="ক্লাস: 9,10" value={classes} onChange={(e) => { setClasses(e.target.value); setVerified(false); }} required /><Input aria-label="শিক্ষাবর্ষ" type="number" min={2000} max={2100} value={edition} onChange={(e) => { setEdition(Number(e.target.value)); setVerified(false); }} /><select aria-label="বইয়ের শিক্ষাধারা" className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={educationType} onChange={(e) => { setEducationType(e.target.value as typeof educationType); setVerified(false); }}><option value="school">School</option><option value="madrasa">Madrasa</option></select></div>
    <Input aria-label="বইয়ের সরকারি উৎস" type="url" placeholder="সরকারি উৎসের HTTPS লিংক" value={source} onChange={(e) => { setSource(e.target.value); setVerified(false); }} required />
    <Input aria-label="বইয়ের আসল PDF লিংক" type="url" placeholder="সরকারি PDF / বই পড়ার লিংক" value={readUrl} onChange={(e) => { setReadUrl(e.target.value); setVerified(false); }} />
    <p className="text-xs text-muted-foreground">ক্লাস কমা দিয়ে লিখবে। বইয়ের পরিচয় বা উৎস বদলালে অধ্যায় পুনরায় যাচাই করতে হবে। PDF এখানে কপি করা হয় না।</p>
    <label className="flex items-center gap-2 text-sm"><Checkbox checked={verified} onCheckedChange={(v) => setVerified(v === true)} />সরকারি তালিকা ও PDF মিলিয়ে দেখেছি</label>
    <label className="flex items-center gap-2 text-sm"><Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} />বই প্রকাশ করো</label>
    <Button type="submit" disabled={save.isPending || (published && !verified)}>বই সংরক্ষণ</Button>
  </form>;
}
