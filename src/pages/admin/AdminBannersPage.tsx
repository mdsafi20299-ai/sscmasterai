import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Loader2, Pencil, Plus, RefreshCw, Trash2, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { formatLocalDateTimeInput, localDateTimeInputToIso } from "@/lib/bannerSchedule";

type Banner = Database["public"]["Tables"]["app_banners"]["Row"];
type BannerMedia = { file: File; preview: string };
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const EXTENSION_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const localInputTime = (value: string | null) => formatLocalDateTimeInput(value, new Date().getTimezoneOffset());
const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

const AdminBannersPage = () => {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Banner | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [startsAt, setStartsAt] = useState(() => formatLocalDateTimeInput(new Date().toISOString(), new Date().getTimezoneOffset()));
  const [expiresAt, setExpiresAt] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isActive, setIsActive] = useState(false);
  const [media, setMedia] = useState<BannerMedia | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBanners = useCallback(async () => {
    setLoading(true);
    const { data, error: resultError } = await supabase.from("app_banners").select("*").order("display_order").order("created_at", { ascending: false });
    if (resultError) {
      setBanners([]);
      setError("Banner তালিকা আনা যায়নি। Super Admin অনুমতি যাচাই করো।");
      setLoading(false);
      return;
    }
    setBanners(data ?? []);
    setError("");
    const previews = await Promise.all((data ?? []).map(async (banner) => {
      const path = banner.image_path ?? banner.video_path;
      if (!path) return [banner.id, ""] as const;
      const { data: signed } = await supabase.storage.from("app-banners-public").createSignedUrl(path, 3600);
      return [banner.id, signed?.signedUrl ?? ""] as const;
    }));
    setMediaPreviews(Object.fromEntries(previews.filter(([, url]) => Boolean(url))));
    setLoading(false);
  }, []);

  useEffect(() => { void loadBanners(); }, [loadBanners]);

  const chooseMedia = (file: File | undefined) => {
    if (!file) return;
    if (!EXTENSION_BY_TYPE[file.type] || file.size > MAX_FILE_BYTES) {
      setError("JPG, PNG, WebP, MP4, WebM বা MOV ফাইল সর্বোচ্চ ২০ MB হতে হবে।");
      return;
    }
    setError("");
    setMedia({ file, preview: URL.createObjectURL(file) });
  };

  const resetForm = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setCtaText("");
    setTargetUrl("");
    setStartsAt(formatLocalDateTimeInput(new Date().toISOString(), new Date().getTimezoneOffset()));
    setExpiresAt("");
    setDisplayOrder("0");
    setIsActive(false);
    setMedia(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const editBanner = (banner: Banner) => {
    setEditing(banner);
    setTitle(banner.title);
    setDescription(banner.description);
    setCtaText(banner.cta_text ?? "");
    setTargetUrl(banner.target_url ?? "");
    setStartsAt(localInputTime(banner.starts_at));
    setExpiresAt(localInputTime(banner.expires_at));
    setDisplayOrder(String(banner.display_order));
    setIsActive(banner.is_active);
    setMedia(null);
  };

  const saveBanner = async () => {
    const cleanTitle = title.trim();
    const cleanTarget = targetUrl.trim();
    if (!cleanTitle || cleanTitle.length > 120 || description.length > 500 || ctaText.length > 40) {
      setError("Title ১–১২০, description সর্বোচ্চ ৫০০ ও button text সর্বোচ্চ ৪০ অক্ষর হতে হবে।");
      return;
    }
    if (cleanTarget && !/^https?:\/\//i.test(cleanTarget)) {
      setError("Target link অবশ্যই HTTP বা HTTPS হতে হবে।");
      return;
    }
    if (!media && !editing) {
      setError("একটি ছবি বা ভিডিও যোগ করো।");
      return;
    }
    const parsedOrder = Number(displayOrder);
    if (!Number.isInteger(parsedOrder) || parsedOrder < 0 || parsedOrder > 10000) {
      setError("Display order ০–১০,০০০-এর মধ্যে দাও।");
      return;
    }
    const timezoneOffset = new Date().getTimezoneOffset();
    const startsAtIso = localDateTimeInputToIso(startsAt, timezoneOffset);
    const expiresAtIso = expiresAt ? localDateTimeInputToIso(expiresAt, timezoneOffset) : null;
    if (!startsAtIso || (expiresAt && !expiresAtIso) || (expiresAtIso && new Date(expiresAtIso) <= new Date(startsAtIso))) {
      setError("শেষের সময় শুরুর সময়ের পরে দাও।");
      return;
    }

    setSaving(true);
    setError("");
    let uploadedPath: string | null = null;
    let imagePath = editing?.image_path ?? null;
    let videoPath = editing?.video_path ?? null;
    const previousPath = editing?.image_path ?? editing?.video_path ?? null;
    if (media) {
      const extension = EXTENSION_BY_TYPE[media.file.type];
      uploadedPath = `public/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("app-banners-public").upload(uploadedPath, media.file, { contentType: media.file.type, upsert: false });
      if (uploadError) {
        setError("Banner media upload হয়নি। Super Admin অনুমতি যাচাই করো।");
        setSaving(false);
        return;
      }
      imagePath = media.file.type.startsWith("image/") ? uploadedPath : null;
      videoPath = media.file.type.startsWith("video/") ? uploadedPath : null;
    }

    const { error: saveError } = await supabase.rpc("admin_upsert_banner", {
      _id: editing?.id ?? null,
      _title: cleanTitle,
      _description: description.trim(),
      _image_path: imagePath,
      _video_path: videoPath,
      _cta_text: ctaText.trim() || null,
      _target_url: cleanTarget || null,
      _starts_at: startsAtIso,
      _expires_at: expiresAtIso,
      _display_order: parsedOrder,
      _is_active: isActive,
    });
    if (saveError) {
      if (uploadedPath) await supabase.storage.from("app-banners-public").remove([uploadedPath]);
      setError("Banner সেভ হয়নি। সময়, link ও অনুমতি যাচাই করো।");
      setSaving(false);
      return;
    }
    if (uploadedPath && previousPath) await supabase.storage.from("app-banners-public").remove([previousPath]);
    resetForm();
    await loadBanners();
    setSaving(false);
  };

  const deleteBanner = async (banner: Banner) => {
    if (!window.confirm(`“${banner.title}” Banner মুছে ফেলবে?`)) return;
    setDeletingId(banner.id);
    const { error: deleteError } = await supabase.rpc("admin_delete_banner", { _id: banner.id });
    if (deleteError) {
      setError("Banner মুছে ফেলা যায়নি। অনুমতি যাচাই করো।");
    } else {
      const path = banner.image_path ?? banner.video_path;
      if (path) await supabase.storage.from("app-banners-public").remove([path]);
      if (editing?.id === banner.id) resetForm();
      await loadBanners();
    }
    setDeletingId(null);
  };

  return (
    <AdminLayout>
      <header className="header-dark px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate("/admin")} className="mb-3 h-8 px-0 text-xs text-primary-foreground/85 hover:bg-transparent hover:text-primary-foreground"><ArrowLeft className="h-4 w-4" /> Dashboard</Button>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-semibold text-primary-foreground/75">CAMPAIGN MANAGEMENT</p><h1 className="text-lg font-black text-primary-foreground">Banner & Ads</h1></div>
          <Button type="button" variant="ghost" size="icon" aria-label="Refresh banners" onClick={() => void loadBanners()} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></Button>
        </div>
      </header>
      <main className="space-y-5 px-4 pb-8 pt-4">
        <section className="space-y-3 border-y border-border py-4" aria-label="Banner editor">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">{editing ? "Banner সম্পাদনা" : "নতুন Banner"}</h2>
            {editing && <Button type="button" variant="ghost" size="sm" onClick={resetForm}>নতুন</Button>}
          </div>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="Banner title" aria-label="Banner title" />
          <Textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} rows={2} placeholder="Description" aria-label="Banner description" />
          <div className="grid grid-cols-2 gap-2">
            <Input value={ctaText} onChange={(event) => setCtaText(event.target.value)} maxLength={40} placeholder="Button text" aria-label="Banner button text" />
            <Input value={targetUrl} onChange={(event) => setTargetUrl(event.target.value)} placeholder="https://…" aria-label="Target link" />
          </div>
          <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
            <ImagePlus className="h-4 w-4" /> {media?.file.name ?? (editing?.image_path || editing?.video_path ? "Media хадেকেছে — নতুন ফাইল বেছে নাও" : "ছবি বা ভিডিও বেছে নাও")}
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onChange={(event) => chooseMedia(event.target.files?.[0])} className="sr-only" />
          </label>
          {(media?.preview || (editing && mediaPreviews[editing.id])) && (
            <div className="relative aspect-square overflow-hidden border border-border">
              {media?.file.type.startsWith("video/") || (!media && editing?.video_path)
                ? <video src={media?.preview ?? mediaPreviews[editing?.id ?? ""]} muted controls className="h-full w-full object-cover" />
                : <img src={media?.preview ?? mediaPreviews[editing?.id ?? ""]} alt="Banner preview" className="h-full w-full object-cover" />}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[10px] text-muted-foreground">শুরু হবে<Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} aria-label="Banner start date" /></label>
            <label className="space-y-1 text-[10px] text-muted-foreground">শেষ হবে (ঐচ্ছিক)<Input type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} aria-label="Banner expiry date" /></label>
          </div>
          <div className="grid grid-cols-[1fr_auto] items-center gap-3">
            <label className="space-y-1 text-[10px] text-muted-foreground">Display order<Input type="number" min="0" max="10000" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} aria-label="Banner display order" /></label>
            <label className="flex items-center gap-2 pt-4 text-xs font-medium text-foreground"><input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} /> চালু</label>
          </div>
          <Button type="button" disabled={saving} onClick={() => void saveBanner()} className="w-full rounded-md">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {saving ? "সেভ হচ্ছে…" : editing ? "পরিবর্তন সেভ" : "Banner তৈরি"}
          </Button>
          <p className="text-[10px] leading-relaxed text-muted-foreground">ছবি/ভিডিও private storage-এ থাকে; Home-এ স্বল্পমেয়াদি signed link-এ দেখা যায়। ২০ MB পর্যন্ত JPG, PNG, WebP, MP4, WebM বা MOV।</p>
        </section>

        {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
        <section className="space-y-3" aria-label="Existing banners">
          <h2 className="text-sm font-bold text-foreground">Campaign list · {banners.length}</h2>
          {loading && <p className="py-5 text-center text-xs text-muted-foreground">Banner আনা হচ্ছে…</p>}
          {!loading && banners.length === 0 && <p className="py-5 text-center text-xs text-muted-foreground">এখনও কোনো Banner তৈরি হয়নি।</p>}
          {banners.map((banner) => (
            <article key={banner.id} className="flex gap-3 border-b border-border py-3">
              <div className="h-16 w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                {mediaPreviews[banner.id] && (banner.video_path
                  ? <video src={mediaPreviews[banner.id]} muted className="h-full w-full object-cover" />
                  : <img src={mediaPreviews[banner.id]} alt="" className="h-full w-full object-cover" />)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><h3 className="truncate text-xs font-bold text-foreground">{banner.title}</h3><p className="mt-0.5 line-clamp-2 text-[10px] text-muted-foreground">{banner.description}</p></div>
                  <span className="shrink-0 text-[9px] font-semibold text-muted-foreground">{banner.is_active ? "চালু" : "বন্ধ"}</span>
                </div>
                <p className="mt-1 text-[9px] text-muted-foreground">{formatDate(banner.starts_at)} — {formatDate(banner.expires_at)} · {banner.impressions} unique signed-in views · {banner.clicks} clicks</p>
                <div className="mt-2 flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => editBanner(banner)} className="h-7 rounded-sm px-2 text-[10px]"><Pencil className="h-3 w-3" /> Edit</Button>
                  <Button type="button" variant="destructive" size="sm" disabled={deletingId === banner.id} onClick={() => void deleteBanner(banner)} className="h-7 rounded-sm px-2 text-[10px]">{deletingId === banner.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />} Delete</Button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>
    </AdminLayout>
  );
};

export default AdminBannersPage;