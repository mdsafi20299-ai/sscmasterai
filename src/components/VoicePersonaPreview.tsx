import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { AudioLines, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import CloudVoiceOrb from "@/components/CloudVoiceOrb";
import { Dialog, DialogPortal } from "@/components/ui/dialog";
import { getVoicePersonaCard, getVoicePersonaGreeting, type VoicePersonaId } from "@/data/voicePersonas";
import { Checkbox } from "@/components/ui/checkbox";

type Props = {
  personaId: VoicePersonaId | null;
  language: string;
  onClose: () => void;
  onSelect: (id: VoicePersonaId, hearIntroduction: boolean) => void;
  onTestVoice: (id: VoicePersonaId) => void;
};

export default function VoicePersonaPreview({ personaId, language, onClose, onSelect, onTestVoice }: Props) {
  const persona = personaId ? getVoicePersonaCard(personaId) : undefined;
  const [hearIntroduction, setHearIntroduction] = useState(false);
  useEffect(() => { setHearIntroduction(false); }, [personaId]);
  return (
    <Dialog open={Boolean(persona)} onOpenChange={(open) => { if (!open) onClose(); }}>
      {persona && <DialogPortal>
        <DialogPrimitive.Overlay className="voice-persona-preview-overlay fixed inset-0 z-[150]" />
        <DialogPrimitive.Content className="voice-persona-preview fixed left-1/2 top-1/2 z-[151] flex max-h-[90dvh] w-[min(90vw,30rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center overflow-y-auto px-5 py-8 text-center focus:outline-none">
          <Button type="button" variant="ghost" size="icon" aria-label="চরিত্র পরিচিতি বন্ধ করো" onClick={onClose} className="absolute right-0 top-0 h-10 w-10 rounded-full"><X className="h-5 w-5" /></Button>
          <div className="voice-persona-preview-orb mb-5"><CloudVoiceOrb personaId={persona.id} /></div>
          <DialogPrimitive.Title className="text-3xl font-bold text-foreground" aria-label={persona.id === "surovi" ? "প্রথম AI কণ্ঠ" : persona.name}>{persona.name}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-3 max-w-sm text-sm leading-relaxed text-foreground">{getVoicePersonaGreeting(persona.id, language)}</DialogPrimitive.Description>
          <label className="mt-5 flex items-center gap-2 text-sm text-foreground"><Checkbox checked={hearIntroduction} onCheckedChange={(checked) => setHearIntroduction(checked === true)} />পরিচয় শুনে নির্বাচন</label>
          <div className="mt-4 flex w-full max-w-xs items-center justify-center gap-3">
            <Button type="button" onClick={() => onSelect(persona.id, hearIntroduction)} className="voice-persona-select h-12 flex-1 rounded-lg text-base font-bold">Select</Button>
            <Button type="button" variant="outline" size="icon" title="কণ্ঠ পরীক্ষা করো" aria-label={`${persona.name} কণ্ঠ পরীক্ষা করো`} onClick={() => onTestVoice(persona.id)} className="h-12 w-12 rounded-lg"><AudioLines className="h-5 w-5" /></Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>}
    </Dialog>
  );
}