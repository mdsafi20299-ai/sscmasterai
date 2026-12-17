import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { importSectionDrafts, parseSectionImport, type ExistingImportSection, type SectionImportRow } from "@/lib/schoolSectionImport";

export default function SchoolSectionBulkImport({ bookId, sections, onImported }: { bookId: string; sections: ExistingImportSection[]; onImported: () => void }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<SectionImportRow[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = () => {
    setRows([]); setMessage("");
    try { setRows(parseSectionImport(text, sections)); } catch (error) { setMessage(error instanceof Error ? error.message : "তালিকা যাচাই করা যায়নি।"); }
  };
  const save = async () => {
    if (busy || !bookId || !rows.length) return;
    setBusy(true); setMessage("");
    const result = await importSectionDrafts(rows, sections, async (row, parentId, order) => {
      const { data, error } = await supabase.rpc("admin_save_school_section", {
        _book_id: bookId, _title: row.title, _type: row.type, _source: row.source_url,
        _text: row.lesson_text, _published: false, _verified: false, _order: order,
        ...(parentId ? { _parent: parentId } : {}),
      });
      if (error || !data) throw new Error("save_failed");
      return data;
    });
    setBusy(false); setRows([]);
    setMessage(`${result.saved}টি খসড়া সংরক্ষিত, ${result.skipped}টি সদৃশ বাদ।${result.failed ? ` “${result.failed}” সংরক্ষণ হয়নি; পরের সারিগুলোও পাঠানো হয়নি। তালিকা আবার যাচাই করে চেষ্টা করো।` : " কোনোটি প্রকাশ করা হয়নি।"}`);
    onImported();
  };
  return <section className="space-y-3 border-t border-border pt-4" aria-label="একসঙ্গে অধ্যায় যোগ">
    <h3 className="font-semibold text-foreground">একসঙ্গে অধ্যায় / টপিক যোগ</h3>
    <p className="text-xs leading-relaxed text-muted-foreground">নির্বাচিত বইয়ের জন্য সর্বোচ্চ ১০০টি সারি। আগে তালিকা যাচাই করো; সব নতুন সারি অযাচাইকৃত খসড়া থাকবে। মূল উৎসের সঙ্গে মিলিয়ে পরে প্রকাশ করতে হবে।</p>
    <p className="break-words text-xs text-muted-foreground">প্রতি সারিতে title, type (chapter বা topic), source_url (HTTPS), ঐচ্ছিক lesson_text; টপিকের জন্য parentTitle-এ মূল অধ্যায়ের নাম দাও।</p>
    <Textarea aria-label="অধ্যায়ের JSON তালিকা" rows={7} disabled={busy} value={text} onChange={(event) => { setText(event.target.value); setRows([]); setMessage(""); }} />
    <Button type="button" variant="outline" disabled={!bookId || busy || !text.trim()} onClick={preview}>তালিকা যাচাই ও দেখো</Button>
    {rows.length > 0 && <><ol className="max-h-64 list-decimal overflow-auto pl-5 text-sm text-foreground">{rows.map((row, index) => <li key={index}>{row.title} · {row.type === "chapter" ? "অধ্যায়" : `টপিক · ${row.parentTitle}`} · খসড়া</li>)}</ol><Button type="button" disabled={busy} onClick={() => void save()}>{busy ? "খসড়া সংরক্ষণ হচ্ছে…" : `${rows.length}টি সারি খসড়া হিসেবে যোগ করো`}</Button></>}
    {message && <p role="status" className="text-sm text-foreground">{message}</p>}
  </section>;
}