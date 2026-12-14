import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A full-width list of choices for the separate chapter and topic screens. */
export default function ChoiceList({ items, onSelect, label }: { items: { key: string; title: string; hint?: string }[]; onSelect: (key: string) => void; label: string }) {
  return <ol aria-label={label} className="divide-y divide-border rounded-lg border border-border bg-card">
    {items.map((item, index) => <li key={item.key}><Button type="button" variant="ghost" onClick={() => onSelect(item.key)} className="h-auto w-full justify-start gap-3 whitespace-normal rounded-none px-4 py-3 text-left">
      <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{index + 1}.</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground">{item.title}</span>{item.hint && <span className="block text-[11px] text-muted-foreground">{item.hint}</span>}</span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Button></li>)}
  </ol>;
}
