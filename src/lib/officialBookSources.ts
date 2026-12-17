import sources from "@/data/officialBookSources.json";

export function officialBookSource(book: { id: string; title: string; edition: number; source_url: string; read_url?: string | null }) {
  const source = (sources as Record<string, typeof sources[keyof typeof sources]>)[book.id];
  const normalize = (value: string) => value.normalize("NFC").replace(/\s+/gu, "").toLocaleLowerCase();
  // Never attach another title's link, or a different edition's reference.
  if (!source || source.edition !== book.edition || normalize(source.title) !== normalize(book.title) || source.sourceUrl !== book.source_url) return null;
  // A Super Admin's saved link takes precedence over the bundled reference.
  return { ...source, readUrl: book.read_url || source.readUrl };
}