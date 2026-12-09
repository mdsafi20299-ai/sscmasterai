import { Loader2, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useVocabularySpeech } from "@/hooks/useVocabularySpeech";
type Speech = ReturnType<typeof useVocabularySpeech>;
export default function WordAudioButton({ id, word, meaning, speech }: { id: string; word: string; meaning: string; speech: Speech }) {
  const selected = speech.active === id;
  return <Button type="button" size="icon" variant="ghost" title={`${word} ও বাংলা অর্থ শোনো`} aria-label={`${word} ও বাংলা অর্থ শোনো`} aria-pressed={selected && speech.status !== "error"} className="h-9 w-9 shrink-0 text-primary" onClick={() => void speech.play(id, word, meaning)}>
    {selected && speech.status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : selected && speech.status === "playing" ? <Square className="h-3 w-3" /> : <Volume2 className="h-4 w-4" />}
  </Button>;
}
