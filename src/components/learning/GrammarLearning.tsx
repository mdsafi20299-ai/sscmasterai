import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import WordAudioButton from "@/components/learning/WordAudioButton";
import { WORD_MINING_VERBS } from "@/data/wordMiningVerbs";
import { GRAMMAR_SECTIONS, getGrammarVerbForms, isGrammarPracticeCorrect, SUBSTITUTION_ROWS, type GrammarLesson } from "@/data/grammarCurriculum";
import type { useVocabularySpeech } from "@/hooks/useVocabularySpeech";

function Practice({ lesson }: { lesson: GrammarLesson }) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const correct = isGrammarPracticeCorrect(answer, lesson.answer);
  return <form className="mt-4 space-y-2 border-t border-border pt-4" onSubmit={(event) => { event.preventDefault(); setChecked(true); }}>
    <p className="text-sm font-medium text-foreground">{lesson.question}</p>
    <div className="flex gap-2"><Input aria-label={`${lesson.title} উত্তর`} value={answer} onChange={(e) => { setAnswer(e.target.value); setChecked(false); }} placeholder="উত্তর" className="min-w-0" /><Button type="submit" size="icon" aria-label="উত্তর যাচাই" title="উত্তর যাচাই" disabled={!answer.trim()}><Check className="h-4 w-4" /></Button></div>
    {checked && <p role="status" className="text-sm text-foreground">{correct ? "সঠিক উত্তর" : "আবার চেষ্টা করো"}</p>}
    <Button type="button" size="sm" variant="ghost" onClick={() => setRevealed(!revealed)}>{revealed ? "উত্তর লুকাও" : "উত্তর দেখো"}</Button>
    {revealed && <p className="text-sm font-semibold text-primary">{lesson.answer}</p>}
  </form>;
}
export default function GrammarLearning({ view, query, speech, allRules = false }: { view: "words" | "rules"; query: string; speech: ReturnType<typeof useVocabularySpeech>; allRules?: boolean }) {
  const [section, setSection] = useState("clues");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [limit, setLimit] = useState(20);
  const verbs = useMemo(() => WORD_MINING_VERBS.filter((verb) => `${verb.forms.join(" ")} ${verb.meaning}`.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim())).sort((a,b) => a.id === "verb-go" ? -1 : b.id === "verb-go" ? 1 : 0), [query]);
  const selected = GRAMMAR_SECTIONS.find((item) => item.id === section) ?? GRAMMAR_SECTIONS[0];
  const lessons = selected.lessons.filter((item) => `${item.title} ${item.explanation} ${item.example}`.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));
  if (view === "words") return <div className="mt-4 space-y-5">
    {verbs.slice(0,limit).map((verb) => <section key={verb.id} className="border-b border-border pb-5">
      <h2 className="mb-3 text-base font-bold text-foreground">{verb.forms[0].toUpperCase()}</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[320px] border-collapse text-left text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="w-10"><span className="sr-only">Audio</span></th><th className="py-2">Form</th><th>Word</th><th>বাংলা অর্থ</th></tr></thead><tbody>
        {getGrammarVerbForms(verb).map((form,index) => <tr key={form.label} className="border-b border-border/60"><td><WordAudioButton id={`${verb.id}-${index}`} word={form.word} meaning={form.meaning} speech={speech} /></td><td className="py-2 pr-2 text-xs text-muted-foreground">{form.label}</td><td className="pr-3 font-semibold text-foreground">{form.word}</td><td className="text-foreground">{form.meaning}</td></tr>)}
      </tbody></table></div>
    </section>)}
    {verbs.length === 0 && <p className="text-sm text-muted-foreground">কিছু পাওয়া যায়নি</p>}
    {verbs.length > limit && <Button variant="outline" onClick={() => setLimit(limit + 20)} className="w-full">আরও দেখো</Button>}
  </div>;
  const visibleSections = allRules ? GRAMMAR_SECTIONS : [selected];
  return <div className="mt-4 space-y-6">
    {!allRules && <div className="flex flex-wrap gap-2" role="group" aria-label="Grammar topics">{GRAMMAR_SECTIONS.map((item) => <Button key={item.id} size="sm" variant={section === item.id ? "secondary" : "outline"} aria-pressed={section === item.id} onClick={() => {setSection(item.id);setExpanded(null);}} className="h-auto min-h-9 whitespace-normal text-xs">{item.title}</Button>)}</div>}
    {visibleSections.map((visibleSection) => {
      const visibleLessons = allRules
        ? visibleSection.lessons
        : lessons;
      return <section key={visibleSection.id}>
        <h2 className="text-base font-bold text-foreground">{visibleSection.title}</h2>
        {visibleSection.id === "substitution" && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[470px] border-collapse text-left text-sm"><thead><tr>{["Subject","Verb","Object","Extension"].map((title) => <th key={title} className="border border-border bg-muted px-3 py-2 text-foreground">{title}</th>)}</tr></thead><tbody>{SUBSTITUTION_ROWS.map((row) => <tr key={row[0]}>{row.map((cell,index) => <td key={index} className="border border-border px-3 py-2 text-foreground">{cell}</td>)}</tr>)}</tbody></table></div>}
        <div className="mt-3 divide-y divide-border">{visibleLessons.map((item) => <section key={item.id} className="py-2">
          <Button variant="ghost" aria-expanded={expanded === item.id} onClick={() => setExpanded(expanded === item.id ? null : item.id)} className="h-auto min-h-12 w-full justify-between gap-3 whitespace-normal px-0 text-left"><span>{visibleSection.lessons.indexOf(item)+1}. {item.title}</span>{expanded === item.id ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}</Button>
          {expanded === item.id && <div className="pb-4 text-sm leading-relaxed text-foreground"><p className="mb-3 rounded-md bg-muted p-3 font-mono text-xs">{item.structure}</p><p>{item.explanation}</p><p className="mt-3 font-semibold">{item.example}</p><p className="text-muted-foreground">{item.translation}</p><p className="mt-3"><span className="font-semibold">সাধারণ ভুল: </span>{item.mistake}</p><Practice lesson={item} /></div>}
        </section>)}</div>
        {!allRules && visibleLessons.length === 0 && <p className="mt-4 text-sm text-muted-foreground">কিছু পাওয়া যায়নি</p>}
      </section>;
    })}
  </div>;
}
