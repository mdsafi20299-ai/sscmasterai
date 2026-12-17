import { Bookmark, BookmarkCheck, Loader2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WordLookupResult } from "@/lib/wordLookup";

const Chips = ({ label, items, onPick }: { label: string; items: string[]; onPick?: (word: string) => void }) => items.length === 0 ? null : (
  <div className="mt-3">
    <p className="text-xs font-bold text-foreground">{label}</p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {items.map((item) => onPick
        ? <Button key={item} type="button" size="sm" variant="secondary" className="h-7 rounded-full px-2.5 text-xs" onClick={() => onPick(item)}>{item}</Button>
        : <span key={item} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">{item}</span>)}
    </div>
  </div>
);

/** Full result for one searched word, with a clear label for dictionary facts versus AI explanation. */
export default function WordLookupCard({ result, saved, saving, onToggleSave, onSearch, onSpeak }: {
  result: WordLookupResult; saved: boolean; saving: boolean;
  onToggleSave: () => void; onSearch: (word: string) => void; onSpeak: () => void;
}) {
  if (result.kind === "not_found") {
    return <section className="mt-4 rounded-lg border border-border bg-card p-4" aria-label="Word result">
      <h2 className="break-words text-lg font-bold text-foreground">{result.word}</h2>
      <p className="mt-2 text-sm text-muted-foreground">এই শব্দটির নিশ্চিত অর্থ পাওয়া যায়নি, তাই কোনো অর্থ বানিয়ে দেখানো হয়নি। বানানটি মিলিয়ে দেখো।</p>
      <Chips label="তুমি কি এটা খুঁজছিলে?" items={result.suggestions} onPick={onSearch} />
    </section>;
  }
  const typeNote = result.wordType === "proper_noun" ? "এটি একটি নাম (Proper noun)।" : result.wordType === "technical" ? "এটি একটি বিশেষ বিষয়ের পরিভাষা (Technical term)।" : "";
  return (
    <section className="mt-4 rounded-lg border border-border bg-card p-4" aria-label="Word result">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-xl font-bold text-foreground">{result.word}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{[result.partOfSpeech, result.ipa].filter(Boolean).join(" • ")}</p>
        </div>
        <Button type="button" size="icon" variant="outline" aria-label={`${result.word} উচ্চারণ শোনো`} onClick={onSpeak}><Volume2 className="h-4 w-4" /></Button>
        <Button type="button" size="icon" variant={saved ? "default" : "outline"} aria-pressed={saved} aria-label={saved ? "সংরক্ষিত শব্দ থেকে সরাও" : "শব্দটি সংরক্ষণ করো"} disabled={saving} onClick={onToggleSave}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        </Button>
      </div>
      {result.bengaliMeaning && <p className="mt-3 text-sm text-foreground"><span className="font-bold">বাংলা অর্থ: </span>{result.bengaliMeaning}</p>}
      {result.englishDefinition && <p className="mt-2 text-sm text-foreground"><span className="font-bold">Definition: </span>{result.englishDefinition}</p>}
      {typeNote && <p className="mt-2 text-xs text-muted-foreground">{typeNote}</p>}
      {result.forms.length > 0 && <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-md bg-muted p-3 text-xs">
        {result.forms.map((form) => <div key={form.label} className="min-w-0"><dt className="text-muted-foreground">{form.label}</dt><dd className="break-words font-bold text-foreground">{form.value}</dd></div>)}
      </dl>}
      {result.examples.length > 0 && <div className="mt-3"><p className="text-xs font-bold text-foreground">Example</p><ul className="mt-1 space-y-1">{result.examples.map((example) => <li key={example} className="text-sm text-muted-foreground">{example}</li>)}</ul></div>}
      <Chips label="Synonyms" items={result.synonyms} onPick={onSearch} />
      <Chips label="Antonyms" items={result.antonyms} onPick={onSearch} />
      {(result.easyBn || result.easyEn) && <div className="mt-3 border-l-2 border-primary/50 pl-3">
        {result.easyBn && <p className="text-sm text-foreground">{result.easyBn}</p>}
        {result.easyEn && <p className="mt-1 text-sm text-muted-foreground">{result.easyEn}</p>}
      </div>}
      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        {result.kind === "dictionary"
          ? "Definition, উচ্চারণ ও উদাহরণ: Free Dictionary API। বাংলা অর্থ, শব্দরূপ, সমার্থক ও বিপরীত শব্দ এবং সহজ ব্যাখ্যা AI-এর তৈরি।"
          : "এই শব্দটি অভিধানে পাওয়া যায়নি; নিচের সব তথ্য AI-এর ব্যাখ্যা, নিশ্চিত অভিধান-ভুক্তি নয়।"}
      </p>
    </section>
  );
}
