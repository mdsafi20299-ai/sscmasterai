import { siFacebook, siInstagram, siTiktok, siWhatsapp } from "simple-icons";

const ICONS = { whatsapp: siWhatsapp, instagram: siInstagram, tiktok: siTiktok, facebook: siFacebook } as const;
export type BrandName = keyof typeof ICONS;

/** Official platform marks (Simple Icons), drawn in currentColor. */
export default function BrandIcon({ name, className = "h-5 w-5" }: { name: BrandName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={ICONS[name].title} className={className} fill="currentColor">
      <path d={ICONS[name].path} />
    </svg>
  );
}

export const BRAND_PATHS = { tiktok: siTiktok.path } as const;
