import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, Download, ExternalLink, MessageCircle, QrCode, ScanLine, UserPlus } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import BrandIcon, { type BrandName } from "@/components/community/BrandIcon";
import QrScannerDialog from "@/components/community/QrScannerDialog";
import { copyText, createTikTokShareCard, deliverImage } from "@/components/community/tiktokShareCard";
import { COMMUNITY_LINKS, adminWhatsAppUrl } from "@/data/communityLinks";
import instagramQr from "@/assets/instagram_profile_qr.png.asset.json";
import communityShare from "@/assets/ssc_master_ai_promo.png.asset.json";

const BADGE: Record<BrandName, string> = {
  whatsapp: "bg-brand-whatsapp text-brand-foreground",
  instagram: "bg-gradient-to-br from-brand-instagram-alt via-brand-instagram to-brand-tiktok-pink text-brand-foreground",
  tiktok: "bg-brand-tiktok text-brand-foreground ring-2 ring-brand-tiktok-cyan/60",
  facebook: "bg-brand-facebook text-brand-foreground",
};

const LinkButton = ({ href, children, variant = "outline", onOpen, label }: { href: string; children: ReactNode; variant?: "default" | "outline" | "secondary"; onOpen?: () => void; label?: string }) => (
  <Button asChild variant={variant} className="community-action">
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onOpen} aria-label={label}>{children}</a>
  </Button>
);

const SocialCard = ({ brand, platform, title, handle, description, children }: { brand: BrandName; platform: string; title: string; handle: string; description: string; children: ReactNode }) => (
  <article className="community-card flex flex-col gap-3" aria-label={`${platform} — ${title}`}>
    <div className="flex items-center gap-3">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${BADGE[brand]}`}><BrandIcon name={brand} className="h-6 w-6" /></span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{platform}</p>
        <h2 className="truncate text-base font-bold text-foreground">{title}</h2>
        <p className="truncate text-xs text-muted-foreground">{handle}</p>
      </div>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
    <div className="mt-auto flex flex-wrap gap-2">{children}</div>
  </article>
);

export default function CommunityPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [channelOpened, setChannelOpened] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [adminMessage, setAdminMessage] = useState<string>(COMMUNITY_LINKS.adminMessageDefault);
  const [shareCard, setShareCard] = useState<Blob | null>(null);
  const [shareCardFailed, setShareCardFailed] = useState(false);
  const [savingCommunityImage, setSavingCommunityImage] = useState(false);

  const saveCommunityImage = async () => {
    if (savingCommunityImage) return;
    setSavingCommunityImage(true);
    try {
      const response = await fetch(communityShare.url);
      if (!response.ok) throw new Error("image_download_failed");
      await deliverImage(await response.blob(), "ssc-master-ai-community.png");
    } catch {
      toast({ title: "ছবি সেভ হয়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setSavingCommunityImage(false);
    }
  };

  useEffect(() => {
    let active = true;
    createTikTokShareCard(COMMUNITY_LINKS.tiktokProfile, COMMUNITY_LINKS.tiktokUsername)
      .then((blob) => { if (active) setShareCard(blob); })
      .catch(() => { if (active) setShareCardFailed(true); });
    return () => { active = false; };
  }, []);

  const copyTikTok = async () => {
    const ok = await copyText(COMMUNITY_LINKS.tiktokProfile);
    toast(ok ? { title: "Profile Link Copied Successfully!" } : { title: "Link copy হয়নি", description: COMMUNITY_LINKS.tiktokProfile, variant: "destructive" });
  };

  const saveTikTokCard = async () => {
    if (!shareCard) return;
    const result = await deliverImage(shareCard, "ssc-master-ai-tiktok.png");
    if (result === "downloaded") toast({ title: "ছবি সেভ হয়েছে", description: "ssc-master-ai-tiktok.png" });
  };

  return (
    <AppLayout wide>
      <div className="header-dark flex items-center gap-3 rounded-b-3xl px-4 pb-6 pt-5">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-wide text-primary-foreground">SSC MASTER AI COMMUNITY</h1>
          <p className="text-xs text-primary-foreground/80">Connect With SSC Master AI — Follow, Join & Stay Updated.</p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5">
        <p className="mb-4 text-center text-[11px] font-bold tracking-[0.2em] text-muted-foreground">CONNECT • FOLLOW • STAY UPDATED</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SocialCard brand="whatsapp" platform="WhatsApp Channel" title="SSC Master AI" handle="Official WhatsApp Channel" description="নতুন আপডেট, পড়ার টিপস আর ঘোষণা সবার আগে পেতে Channel-এ যোগ দাও।">
            <LinkButton href={COMMUNITY_LINKS.whatsappChannel} variant="default" onOpen={() => setChannelOpened(true)} label="WhatsApp Channel Follow"><UserPlus className="h-4 w-4" />Follow</LinkButton>
            {channelOpened && <LinkButton href={COMMUNITY_LINKS.whatsappChannel} label="View Channel"><ExternalLink className="h-4 w-4" />View Channel</LinkButton>}
          </SocialCard>

          <SocialCard brand="instagram" platform="Instagram" title="SSC Master AI" handle={`@${COMMUNITY_LINKS.instagramUsername}`} description="ছবি, রিল আর শেখার কনটেন্ট দেখতে Follow করো, প্রশ্ন থাকলে Message পাঠাও।">
            <LinkButton href={COMMUNITY_LINKS.instagramProfile} variant="default" label="Instagram Follow"><UserPlus className="h-4 w-4" />Follow</LinkButton>
            <LinkButton href={COMMUNITY_LINKS.instagramMessage} label="Instagram Message"><MessageCircle className="h-4 w-4" />Message</LinkButton>
            <Button type="button" variant="secondary" className="community-action basis-full" onClick={() => setQrOpen(true)}><QrCode className="h-4 w-4" />Instagram QR Code</Button>
          </SocialCard>

          <SocialCard brand="tiktok" platform="TikTok" title="SSC Master AI" handle={`@${COMMUNITY_LINKS.tiktokUsername}`} description="ছোট ভিডিওতে সহজ ব্যাখ্যা। Message করতে প্রোফাইল খুলে সেখানে Message অপশন ব্যবহার করো।">
            <LinkButton href={COMMUNITY_LINKS.tiktokProfile} variant="default" label="TikTok Follow"><UserPlus className="h-4 w-4" />Follow</LinkButton>
            <LinkButton href={COMMUNITY_LINKS.tiktokProfile} label="TikTok Message"><MessageCircle className="h-4 w-4" />Message</LinkButton>
            <Button type="button" variant="secondary" className="community-action" onClick={() => void copyTikTok()}><Copy className="h-4 w-4" />Copy Link</Button>
            <Button type="button" variant="secondary" className="community-action" disabled={!shareCard} onClick={() => void saveTikTokCard()}><Download className="h-4 w-4" />{shareCardFailed ? "ছবি তৈরি হয়নি" : "Save Image"}</Button>
          </SocialCard>

          <SocialCard brand="facebook" platform="Facebook" title="SSC Master AI" handle="Official Facebook Profile" description="Facebook-এ Follow করে আপডেট পাও, Messenger-এ সরাসরি কথা বলো।">
            <LinkButton href={COMMUNITY_LINKS.facebookProfile} variant="default" label="Facebook Follow"><UserPlus className="h-4 w-4" />Follow</LinkButton>
            <LinkButton href={COMMUNITY_LINKS.facebookMessage} label="Facebook Message"><MessageCircle className="h-4 w-4" />Message</LinkButton>
          </SocialCard>
        </div>

        <section className="community-card mt-5 flex flex-col gap-3" aria-label="SSC MASTER AI ADMIN SUPPORT">
          <div className="flex items-center gap-3">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${BADGE.whatsapp}`}><BrandIcon name="whatsapp" className="h-6 w-6" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">SSC MASTER AI ADMIN SUPPORT</p>
              <h2 className="text-base font-bold text-foreground">SSC Master AI Admin</h2>
              <p className="text-sm font-semibold text-foreground">{COMMUNITY_LINKS.adminPhoneDisplay}</p>
            </div>
            <span className="rounded-full bg-brand-whatsapp/15 px-2.5 py-1 text-[11px] font-semibold text-brand-whatsapp">Available</span>
          </div>
          <label className="text-xs font-medium text-muted-foreground" htmlFor="admin-message">Message (চাইলে বদলাতে পারো)</label>
          <Textarea id="admin-message" value={adminMessage} onChange={(event) => setAdminMessage(event.target.value)} maxLength={1000} rows={2} className="text-sm" />
          <Button asChild className="community-action flex-none sm:self-end sm:px-6">
            <a href={adminWhatsAppUrl(adminMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Message Admin</a>
          </Button>
        </section>
        <p className="mt-4 text-center text-[11px] text-muted-foreground">Follow বা Message সংশ্লিষ্ট অ্যাপে হয়; এখানে Follow-এর অবস্থা দেখানো হয় না।</p>
        <section className="mt-8 border-t border-border pt-6" aria-label="SSC Master AI community image">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-foreground">SSC Master AI</h2>
            <Button variant="outline" disabled={savingCommunityImage} onClick={() => void saveCommunityImage()}><Download className="mr-2 h-4 w-4" />Save Image</Button>
          </div>
          <img src={communityShare.url} alt="SSC Master AI — Study, Practice, Prepare, Succeed" loading="lazy" width={1672} height={941} className="h-auto w-full rounded-lg object-contain" />
        </section>
      </div>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-h-[92dvh] max-w-sm overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Instagram QR Code</DialogTitle>
            <DialogDescription>@{COMMUNITY_LINKS.instagramUsername} — Instagram অ্যাপের ক্যামেরা বা যেকোনো QR স্ক্যানার দিয়ে স্ক্যান করো।</DialogDescription>
          </DialogHeader>
          <img src={instagramQr.url} alt={`@${COMMUNITY_LINKS.instagramUsername} Instagram QR code`} className="mx-auto h-auto max-h-[60dvh] w-full rounded-2xl object-contain" />
          <div className="flex gap-2">
            <Button type="button" className="flex-1 gap-1.5" onClick={() => { setQrOpen(false); setScannerOpen(true); }}><ScanLine className="h-4 w-4" />Scan QR</Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setQrOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
      <QrScannerDialog open={scannerOpen} onOpenChange={setScannerOpen} />
    </AppLayout>
  );
}
