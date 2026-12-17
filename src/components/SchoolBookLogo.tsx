import { bookArtworkId, bookLogoStyle, hashText } from "@/lib/bookLogo";

// Every pointer in book-covers is one book's illustration, keyed by its file name.
const ARTWORK_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<{ url: string }>("@/assets/book-covers/*.webp.asset.json", { eager: true, import: "default" }))
    .map(([path, asset]) => [path.split("/").pop()!.replace(".webp.asset.json", ""), asset.url]),
);

/** A clean cover for each class + book title: the book's own illustration with only its title and class written at the bottom. */
export default function SchoolBookLogo({ title, studentClass, className = "" }: { title: string; studentClass: number | string | null | undefined; className?: string }) {
  const style = bookLogoStyle(title, studentClass);
  const id = `book-${hashText(`${studentClass ?? ""}::${title.trim()}`).toString(36)}`;
  const artworkUrl = ARTWORK_URLS[bookArtworkId(title)];
  const main = `hsl(${style.hue} 72% 46%)`;
  const deep = `hsl(${style.hue} 70% 20%)`;
  const shadow = { paintOrder: "stroke", stroke: deep, strokeWidth: 3, strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 160 213" role="img" aria-label={`${title} বইয়ের লোগো`} className={`book-cover-art ${className}`} data-book-logo={id}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={main} /><stop offset="1" stopColor={deep} /></linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.62" stopColor={deep} stopOpacity="0" /><stop offset="1" stopColor={deep} stopOpacity="0.7" /></linearGradient>
        <clipPath id={`${id}-clip`}><rect width="160" height="213" rx="14" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        {/* The illustration stays bright and uncovered: no boxes, badges or patterns on top of it. */}
        {artworkUrl ? <image href={artworkUrl} x="0" y="0" width="160" height="213" preserveAspectRatio="xMidYMid slice" /> : <rect width="160" height="213" fill={`url(#${id})`} />}
        <rect width="160" height="213" fill={`url(#${id}-shade)`} />
      </g>
      <text x="80" y="188" textAnchor="middle" fontSize="12" fontWeight="800" fill="white" style={shadow}>{title.length > 18 ? `${title.slice(0, 17)}…` : title}</text>
      <text x="80" y="204" textAnchor="middle" fontSize="9" fontWeight="700" fill="white" style={shadow}>{`Class ${studentClass ?? ""}`}</text>
    </svg>
  );
}
