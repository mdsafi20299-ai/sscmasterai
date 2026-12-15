import scienceArtwork from "@/assets/books/science.webp.asset.json";
import mathematicsArtwork from "@/assets/books/mathematics.webp.asset.json";
import languageArtwork from "@/assets/books/language.webp.asset.json";
import geographyArtwork from "@/assets/books/geography.webp.asset.json";
import technologyArtwork from "@/assets/books/technology.webp.asset.json";
import lifeScienceArtwork from "@/assets/books/life-science.webp.asset.json";
import { bookArtworkTheme, bookLogoStyle, hashText, type BookArtworkTheme, type BookLogoLayout, type BookLogoPattern } from "@/lib/bookLogo";

const ARTWORK_URLS: Record<BookArtworkTheme, string> = {
  science: scienceArtwork.url,
  mathematics: mathematicsArtwork.url,
  language: languageArtwork.url,
  geography: geographyArtwork.url,
  technology: technologyArtwork.url,
  "life-science": lifeScienceArtwork.url,
};

function Pattern({ kind, color }: { kind: BookLogoPattern; color: string }) {
  if (kind === "rings") return <g fill="none" stroke={color} strokeWidth="3">{[30, 52, 74].map((r) => <circle key={r} cx="150" cy="40" r={r} />)}</g>;
  if (kind === "stripes") return <g stroke={color} strokeWidth="8">{[0, 26, 52, 78, 104].map((x) => <line key={x} x1={x - 40} y1="0" x2={x + 60} y2="200" />)}</g>;
  if (kind === "dots") return <g fill={color}>{Array.from({ length: 30 }, (_, i) => <circle key={i} cx={12 + (i % 6) * 28} cy={14 + Math.floor(i / 6) * 28} r="3.5" />)}</g>;
  if (kind === "waves") return <g fill="none" stroke={color} strokeWidth="4">{[150, 170, 190].map((y) => <path key={y} d={`M0 ${y} Q40 ${y - 22} 80 ${y} T160 ${y}`} />)}</g>;
  if (kind === "triangles") return <g fill={color}>{Array.from({ length: 24 }, (_, i) => { const x = (i % 6) * 30; const y = Math.floor(i / 6) * 56; return <path key={i} d={`M${x} ${y + 20} l12 -20 l12 20z`} />; })}</g>;
  if (kind === "chevrons") return <g fill="none" stroke={color} strokeWidth="5">{[20, 60, 100, 140, 180].map((y) => <path key={y} d={`M0 ${y} L40 ${y - 18} L80 ${y} L120 ${y - 18} L160 ${y}`} />)}</g>;
  return <g stroke={color} strokeWidth="2">{[20, 50, 80, 110, 140].map((v) => <g key={v}><line x1={v} y1="0" x2={v} y2="213" /><line x1="0" y1={v} x2="160" y2={v} /></g>)}</g>;
}

function Emblem({ layout, tilt, accent, deep, main, symbol }: { layout: BookLogoLayout; tilt: number; accent: string; deep: string; main: string; symbol: string }) {
  const text = (y: number, fill: string, size = 38) => <text x="80" y={y} textAnchor="middle" fontSize={size} fontWeight="800" fill={fill}>{symbol}</text>;
  if (layout === "banner") return <g><rect x="0" y="62" width="160" height="64" fill={accent} /><rect x="0" y="62" width="160" height="6" fill="white" opacity="0.5" />{text(108, deep, 40)}</g>;
  if (layout === "diamond") return <g transform={`rotate(${tilt} 80 94)`}><rect x="46" y="60" width="68" height="68" rx="10" transform="rotate(45 80 94)" fill={accent} stroke="white" strokeWidth="3" />{text(107, deep, 34)}</g>;
  if (layout === "split") return <g><path d="M0 0 H160 V118 L0 150 Z" fill={accent} opacity="0.9" /><circle cx="80" cy="86" r="34" fill="white" opacity="0.95" />{text(99, main, 34)}</g>;
  if (layout === "hexagon") return <g transform={`rotate(${tilt / 2} 80 94)`}><path d="M80 50 L118 72 L118 116 L80 138 L42 116 L42 72 Z" fill={deep} stroke={accent} strokeWidth="5" />{text(108, accent, 36)}</g>;
  if (layout === "frame") return <g><rect x="22" y="48" width="116" height="92" rx="6" fill="none" stroke={accent} strokeWidth="4" /><rect x="30" y="56" width="100" height="76" rx="4" fill={accent} opacity="0.25" />{text(108, "white", 42)}</g>;
  return <g transform={`rotate(${tilt} 80 92)`}><circle cx="80" cy="92" r="40" fill={accent} opacity="0.95" />{text(106, deep)}</g>;
}

/** A unique, code-drawn cover logo for each class + book title; layout, pattern and colours all vary. */
export default function SchoolBookLogo({ title, studentClass, className = "" }: { title: string; studentClass: number | string | null | undefined; className?: string }) {
  const style = bookLogoStyle(title, studentClass);
  const id = `book-${hashText(`${studentClass ?? ""}::${title.trim()}`).toString(36)}`;
  const artworkUrl = ARTWORK_URLS[bookArtworkTheme(title)];
  const main = `hsl(${style.hue} 72% 46%)`;
  const deep = `hsl(${style.hue} 70% 24%)`;
  const accent = `hsl(${style.accentHue} 85% 62%)`;
  return (
    <svg viewBox="0 0 160 213" role="img" aria-label={`${title} বইয়ের লোগো`} className={`book-cover-art ${className}`} data-book-logo={id}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={main} /><stop offset="1" stopColor={deep} /></linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={deep} stopOpacity="0.04" /><stop offset="0.58" stopColor={deep} stopOpacity="0.08" /><stop offset="1" stopColor={deep} stopOpacity="0.92" /></linearGradient>
        <clipPath id={`${id}-clip`}><rect width="160" height="213" rx="14" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <image href={artworkUrl} x="0" y="0" width="160" height="213" preserveAspectRatio="xMidYMid slice" />
        <rect width="160" height="213" fill={`url(#${id})`} opacity="0.22" />
        <rect width="160" height="213" fill={`url(#${id}-shade)`} />
        <g opacity="0.14"><Pattern kind={style.pattern} color="white" /></g>
        <Emblem layout={style.layout} tilt={style.tilt} accent={accent} deep={deep} main={main} symbol={style.symbol} />
        <rect x="0" y="0" width="10" height="213" fill={deep} opacity="0.55" />
      </g>
      <rect x="106" y="12" width="44" height="26" rx="13" fill="white" opacity="0.92" />
      <text x="128" y="30" textAnchor="middle" fontSize="13" fontWeight="800" fill={deep}>{`C-${studentClass ?? ""}`}</text>
      <text x="82" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="white">{title.length > 18 ? `${title.slice(0, 17)}…` : title}</text>
      <text x="82" y="190" textAnchor="middle" fontSize="8" fill="white" opacity="0.8">SSC MASTER AI · ২০২৬</text>
    </svg>
  );
}
