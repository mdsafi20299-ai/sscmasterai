import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export type StudyPathStep = { label: string; onClick?: () => void };

/** বই › অধ্যায় › টপিক breadcrumb; earlier steps are clickable to go back. */
export default function StudyPathBar({ steps }: { steps: StudyPathStep[] }) {
  return <nav aria-label="বই, অধ্যায় ও টপিক" className="flex flex-wrap items-center gap-1 text-xs">
    {steps.map((step, index) => <span key={`${index}-${step.label}`} className="flex items-center gap-1">
      {index > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
      {step.onClick ? <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={step.onClick}>{step.label}</Button> : <span className="font-semibold text-foreground">{step.label}</span>}
    </span>)}
  </nav>;
}
