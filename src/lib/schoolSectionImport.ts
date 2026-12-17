import { z } from "zod";

const rowSchema = z.object({
  title: z.string().trim().min(1).max(250),
  type: z.enum(["chapter", "topic"]),
  parentTitle: z.string().trim().max(250).optional(),
  source_url: z.string().url().refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  }, "HTTPS উৎস দরকার"),
  lesson_text: z.string().max(20000).default(""),
}).strict();
export type SectionImportRow = z.infer<typeof rowSchema>;
export type ExistingImportSection = { id: string; title: string; section_type: string; parent_id: string | null };
const key = (title: string) => title.trim().normalize("NFC");

export function parseSectionImport(text: string, existing: ExistingImportSection[]) {
  let input: unknown;
  try { input = JSON.parse(text); } catch { throw new Error("সঠিক JSON তালিকা লিখতে হবে।"); }
  const result = z.array(rowSchema).min(1).max(100).safeParse(input);
  if (!result.success) throw new Error("১–১০০টি নাম, chapter/topic ধরন ও HTTPS উৎসসহ সারি দরকার; অতিরিক্ত ফিল্ড গ্রহণ করা হয় না।");
  const chapters = new Set(existing.filter((row) => row.section_type === "chapter").map((row) => key(row.title)));
  result.data.filter((row) => row.type === "chapter").forEach((row) => chapters.add(key(row.title)));
  const seen = new Set<string>();
  for (const row of result.data) {
    if (row.type === "topic" && (!row.parentTitle || !chapters.has(key(row.parentTitle)))) throw new Error(`“${row.title}” টপিকের মূল অধ্যায় পাওয়া যায়নি।`);
    if (row.type === "chapter" && row.parentTitle) throw new Error("অধ্যায়ের parentTitle থাকবে না।");
    const identity = `${row.type}:${key(row.parentTitle ?? "")}:${key(row.title)}`;
    if (seen.has(identity)) throw new Error(`“${row.title}” একই তালিকায় দুবার আছে।`);
    seen.add(identity);
  }
  return [...result.data.filter((row) => row.type === "chapter"), ...result.data.filter((row) => row.type === "topic")];
}

export async function importSectionDrafts(rows: SectionImportRow[], existing: ExistingImportSection[], save: (row: SectionImportRow, parentId: string | null, order: number) => Promise<string>) {
  const known = [...existing];
  let saved = 0, skipped = 0;
  for (const row of rows) {
    const parentId = row.type === "topic" ? known.find((item) => item.section_type === "chapter" && key(item.title) === key(row.parentTitle ?? ""))?.id : null;
    if (row.type === "topic" && !parentId) return { saved, skipped, failed: row.title };
    if (known.some((item) => item.section_type === row.type && key(item.title) === key(row.title) && item.parent_id === parentId)) { skipped++; continue; }
    try {
      const id = await save(row, parentId, known.length + 1);
      known.push({ id, title: row.title, section_type: row.type, parent_id: parentId });
      saved++;
    } catch { return { saved, skipped, failed: row.title }; }
  }
  return { saved, skipped, failed: null };
}