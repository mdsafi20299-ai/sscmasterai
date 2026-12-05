import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Image, Loader2, Plus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { signedImageUrl, type StoredImage } from '@/lib/imageStore';
import { downloadGeneratedImage } from '@/lib/imageDownload';
import { toast } from 'sonner';

function ImageThumbnail({ path, label }: { path: string; label: string }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    signedImageUrl(path).then((value) => { if (active) setUrl(value); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [path]);
  return url ? <img src={url} alt={label} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center bg-muted text-muted-foreground">{failed ? <Image className="h-6 w-6" /> : <Loader2 className="h-5 w-5 animate-spin" />}</span>;
}

export default function ImageStorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [collection, setCollection] = useState<{ owner: string; items: StoredImage[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [more, setMore] = useState(false);
  const [selected, setSelected] = useState<{ owner: string; item: StoredImage; url: string } | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const items = collection?.owner === user?.id ? collection.items : [];
  const preview = selected?.owner === user?.id ? selected : null;
  const load = async (append = false) => {
    if (!user) return;
    const owner = user.id;
    setLoading(true); setError('');
    const offset = append ? items.length : 0;
    const { data, error: fetchError } = await supabase.from('ai_generated_images').select('*').eq('user_id', owner).order('created_at', { ascending: false }).order('id').range(offset, offset + 47);
    if (fetchError) setError('সংগ্রহ আনা যায়নি; আবার চেষ্টা করো।');
    else { setCollection({ owner, items: append ? [...items, ...(data ?? [])] : data ?? [] }); setMore((data?.length ?? 0) === 48); }
    setLoading(false);
  };
  useEffect(() => { setCollection(null); setSelected(null); setError(''); setMore(false); void load(); }, [user?.id]);
  const open = async (item: StoredImage) => {
    if (!user) return;
    const owner = user.id;
    try { setSelected({ owner, item, url: await signedImageUrl(item.storage_path) }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'ছবি খোলা যায়নি।'); }
  };
  const download = async (item: StoredImage) => {
    if (downloading) return;
    setDownloading(item.id);
    try {
      const outcome = await downloadGeneratedImage(await signedImageUrl(item.storage_path), item.id);
      toast.success(outcome === 'gallery' ? 'Gallery-এর SSC Master AI অ্যালবামে সংরক্ষিত হয়েছে।' : 'Download শুরু হয়েছে; ফোনের Downloads দেখো।');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'সংরক্ষণ হয়নি; ফোনের অনুমতি ও খালি জায়গা পরীক্ষা করো।'); }
    finally { setDownloading(null); }
  };
  return <AppLayout wide>
    <header className="flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate('/chat')}><ArrowLeft className="h-5 w-5" /></Button>
      <div className="min-w-0 flex-1"><h1 className="text-xl font-bold text-foreground">Image Store</h1><p className="text-xs text-muted-foreground">{items.length ? `${items.length}${more ? '+' : ''} ছবি` : 'তোমার ছবির সংগ্রহ'}</p></div>
      <Button variant="ghost" size="icon" title="আবার লোড করো" aria-label="সংগ্রহ আবার লোড করো" disabled={loading || !user} onClick={() => void load()}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></Button>
      <Button size="icon" title="ছবি তৈরি করো" aria-label="ছবি তৈরি করো" onClick={() => navigate('/image-create')}><Plus className="h-5 w-5" /></Button>
    </header>
    <main className="px-4 py-5 sm:px-6">
      {!user ? <div className="py-20 text-center"><Image className="mx-auto mb-4 h-10 w-10 text-primary" /><p className="mb-5 text-sm text-muted-foreground">নিজের ছবির সংগ্রহ দেখতে লগইন করো।</p><Button onClick={() => navigate('/auth')}>লগইন</Button></div> : <>
        {error && <div role="alert" className="mb-5 flex items-center justify-between gap-3 border-b border-border py-3 text-sm text-destructive">{error}<Button size="sm" variant="outline" onClick={() => void load()}>আবার চেষ্টা</Button></div>}
        {loading && items.length === 0 ? <div role="status" className="grid min-h-72 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : items.length === 0 && !error ? <div className="py-20 text-center"><Image className="mx-auto mb-5 h-12 w-12 text-primary" /><p className="mb-5 text-sm text-muted-foreground">এখনো কোনো ছবি নেই।</p><Button onClick={() => navigate('/image-create')}><Plus className="mr-2 h-4 w-4" />ছবি তৈরি করো</Button></div> : <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((item) => <article key={item.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
            <Button variant="ghost" aria-label={`ছবি খোলো: ${item.prompt}`} className="block aspect-square h-auto w-full overflow-hidden rounded-none p-0" onClick={() => void open(item)}><ImageThumbnail path={item.storage_path} label={item.prompt} /></Button>
            <div className="p-3"><p className="line-clamp-2 min-h-10 break-words text-xs leading-5 text-foreground">{item.prompt}</p><div className="mt-2 flex items-center justify-between gap-1"><time className="text-[10px] text-muted-foreground" dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString('bn-BD')}</time><Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" title="Download" aria-label="ছবি ডাউনলোড করো" disabled={downloading !== null} onClick={() => void download(item)}>{downloading === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}</Button></div></div>
          </article>)}
        </div>}
        {more && <div className="mt-6 text-center"><Button variant="outline" disabled={loading} onClick={() => void load(true)}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}আরও ছবি</Button></div>}
      </>}
    </main>
    <Dialog open={Boolean(preview)} onOpenChange={(value) => { if (!value) setSelected(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>Image Store</DialogTitle></DialogHeader>{preview && <><img src={preview.url} alt={preview.item.prompt} className="max-h-[60dvh] w-full object-contain" /><p className="break-words text-sm text-muted-foreground">{preview.item.prompt}</p><Button disabled={downloading !== null} onClick={() => void download(preview.item)}><Download className="mr-2 h-4 w-4" />Download</Button></>}</DialogContent></Dialog>
  </AppLayout>;
}