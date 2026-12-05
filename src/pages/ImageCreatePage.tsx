import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Images, Loader2, Sparkles, Wand2 } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { createAiImage, type GeneratedImageResult } from '@/lib/imageStore';
import GeneratedImageControls from '@/components/GeneratedImageControls';
import { toast } from 'sonner';

const PRESETS = ['একজন বাঙালি ছাত্র বই পড়ছে সূর্যাস্তের আলোয়', '3D cartoon robot teacher with a chalkboard', 'একটি ভবিষ্যতের শহর রাতের আকাশে', 'A clean educational logo with an open book'];
export default function ImageCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const privacy = params.get('privacy') === 'temporary' || params.get('privacy') === 'incognito' ? params.get('privacy') ?? 'normal' : 'normal';
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ owner: string; value: GeneratedImageResult } | null>(null);
  const visible = result?.owner === user?.id ? result.value : null;
  useEffect(() => { setResult(null); }, [user?.id, privacy]);
  const generate = async () => {
    if (!user) { toast.error('ছবি বানাতে লগইন করো।'); return; }
    if (!prompt.trim() || loading) return;
    const owner = user.id;
    setLoading(true); setResult(null);
    try {
      const value = await createAiImage(prompt.trim(), privacy);
      setResult({ owner, value });
      if (privacy === 'normal' && !value.saved) toast.error('ছবি তৈরি হয়েছে, সংগ্রহে জমা হয়নি; Save to Image Store চাপো।');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'ছবি তৈরি হয়নি।'); }
    finally { setLoading(false); }
  };
  return <AppLayout wide>
    <header className="flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6"><Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate('/chat')}><ArrowLeft className="h-5 w-5" /></Button><h1 className="min-w-0 flex-1 text-xl font-bold text-foreground">AI Image Create</h1><Button variant="outline" size="sm" onClick={() => navigate('/image-store')}><Images className="mr-2 h-4 w-4" />Image Store</Button></header>
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      {privacy !== 'normal' && <p role="status" className="text-xs text-muted-foreground">{privacy === 'incognito' ? 'Incognito' : 'Temporary'} · Save না করলে ছবিটি সংগ্রহে জমা হবে না।</p>}
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void generate(); }}><Textarea aria-label="ছবির বিবরণ" placeholder="কী ছবি বানাবে? বাংলায় বা ইংরেজিতে লেখো…" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={2000} rows={4} className="resize-none bg-card" /><div className="flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{prompt.length}/2000</span><Button type="submit" disabled={loading || !prompt.trim()}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Generate</Button></div></form>
      <div className="flex flex-wrap gap-2">{PRESETS.map((preset) => <Button key={preset} size="sm" variant="outline" disabled={loading} className="h-auto max-w-full whitespace-normal text-left text-xs" onClick={() => setPrompt(preset)}>{preset}</Button>)}</div>
      <section className="min-h-80 border-t border-border pt-6" aria-label="তৈরি ছবি">{loading ? <div role="status" className="flex min-h-72 flex-col items-center justify-center gap-3 text-muted-foreground"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="text-sm">ছবি তৈরি হচ্ছে…</p></div> : visible ? <><img src={visible.image} alt={prompt} className="w-full rounded-lg object-contain" /><p role="status" className="my-3 text-xs text-muted-foreground">100% · ছবি তৈরি সম্পূর্ণ</p><GeneratedImageControls key={visible.id} image={visible.image} result={visible} /></> : <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-muted-foreground"><Wand2 className="h-10 w-10 text-primary" /><p className="text-sm">তোমার ছবি এখানে দেখা যাবে।</p></div>}</section>
    </main>
  </AppLayout>;
}
