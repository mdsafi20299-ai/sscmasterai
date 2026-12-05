import { useState } from 'react';
import { Bookmark, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { downloadGeneratedImage } from '@/lib/imageDownload';
import { saveGeneratedImage, type GeneratedImageResult } from '@/lib/imageStore';
import { toast } from 'sonner';

export default function GeneratedImageControls({ image, result }: { image: string; result?: GeneratedImageResult }) {
  const [busy, setBusy] = useState<'save' | 'download' | null>(null);
  const [saved, setSaved] = useState(Boolean(result?.saved));
  const save = async () => {
    if (!result || busy) return;
    setBusy('save');
    try { await saveGeneratedImage(result); setSaved(true); toast.success('Image Store-এ জমা হয়েছে।'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'জমা হয়নি; আবার চেষ্টা করো।'); }
    finally { setBusy(null); }
  };
  const download = async () => {
    if (busy) return;
    setBusy('download');
    try {
      const outcome = await downloadGeneratedImage(image, result?.id ?? String(Date.now()));
      toast.success(outcome === 'gallery' ? 'Gallery-এর SSC Master AI অ্যালবামে সংরক্ষিত হয়েছে।' : 'Download শুরু হয়েছে; ফোনের Downloads দেখো।');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'সংরক্ষণ হয়নি; ফোনের অনুমতি ও খালি জায়গা পরীক্ষা করো।'); }
    finally { setBusy(null); }
  };
  return <div className="mb-3 flex flex-wrap items-center gap-2">
    <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => void download()}>{busy === 'download' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Download</Button>
    {result && !saved && <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => void save()}>{busy === 'save' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bookmark className="mr-2 h-4 w-4" />}Save to Image Store</Button>}
    {saved && <span role="status" className="text-xs text-muted-foreground">Image Store-এ সংরক্ষিত</span>}
  </div>;
}