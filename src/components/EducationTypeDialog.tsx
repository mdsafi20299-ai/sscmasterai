import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import schoolArt from "@/assets/edu-school.webp.asset.json";
import madrasaArt from "@/assets/edu-madrasa.webp.asset.json";
import type { EducationType } from "@/lib/studentClass";

const CARDS: Array<{ id: EducationType; title: string; detail: string; image: string }> = [
  { id: "school", title: "School", detail: "সাধারণ স্কুলের পাঠ্যক্রম — NCTB-র বই, বিষয় ও পরীক্ষা।", image: schoolArt.url },
  { id: "madrasa", title: "Madrasa", detail: "মাদ্রাসার পাঠ্যক্রম — ইবতেদায়ি ও দাখিল স্তরের বই ও বিষয়।", image: madrasaArt.url },
];

/** School or Madrasa choice shown when a student registers; the answer decides which books they see. */
export default function EducationTypeDialog({ open, studentClass, selected, busy = false, onSelect, onOpenChange }: {
  open: boolean; studentClass: number | null; selected: EducationType | null; busy?: boolean;
  onSelect: (value: EducationType) => void; onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-xl overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-lg font-bold">Choose Your Education System</DialogTitle>
          <DialogDescription className="text-xs">
            নিবন্ধন সম্পন্ন হয়েছে। {studentClass ? `Class ${studentClass} · ` : ""}তুমি কোথায় পড়ো? সেই অনুযায়ী তোমার বই ও বিষয় দেখানো হবে। একবার বেছে নিলে পরে পরিবর্তন শুধু Super Admin যাচাই করে করতে পারে।
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {CARDS.map((card) => {
            const active = selected === card.id;
            return (
              <article key={card.id} className={`education-type-card relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-card transition-shadow ${active ? "border-primary ring-2 ring-primary/40" : "border-border"}`}>
                <img src={card.image} alt="" width={480} height={480} className="aspect-[4/3] w-full object-cover" />
                {active && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3.5 w-3.5" /></span>}
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <h3 className="text-sm font-bold">{card.title}</h3>
                  <p className="flex-1 text-[11px] leading-relaxed text-muted-foreground">{card.detail}</p>
                  <Button type="button" size="sm" disabled={busy} variant={active ? "default" : "outline"} aria-pressed={active} onClick={() => onSelect(card.id)} className="h-9 w-full">
                    {active ? "Selected" : `Select ${card.title}`}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
