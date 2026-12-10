import { bookLogoStyle, type BookLogoPattern } from "@/lib/bookLogo";

function Pattern({ kind, color }: { kind: BookLogoPattern; color: string }) {
  if (kind === "rings") return <g fill="none" stroke={color} strokeWidth="3">{[30, 52, 74].map((r) => <circle key={r} cx="150" cy="40" r={r} />)}</g>;
  if (kind === "stripes") return <g stroke={color} strokeWidth="8">{[0, 26, 52, 78, 104].map((x) => <line key={x} x1={x - 40} y1="0" x2={x + 60} y2="200" />)}</g>;
  if (kind === "dots") return <g fill={color}>{Array.from({ length: 30 }, (_, i) => <circle key={i} cx={12 + (i % 6) * 28} cy={14 + Math.floor(i / 6) * 28} r="3.5" />)}</g>;
  if (kind === "waves") return <g fill="none" stroke={color} strokeWidth="4">{[150, 170, 190].map((y) => <path key={y} d={`M0 ${y} Q40 ${y - 22} 80 ${y} T160 ${y}`} />)}</g>;
  return <g stroke={color} strokeWidth="2">{[20, 50, 80, 110, 140].map((v) => <g key={v}><line x1={v} y1="0" x2={v} y2="213" /><line x1="0" y1={v} x2="160" y2={v} /></g>)}</g>;
}

/** A unique, code-drawn cover logo for each class + book title. */
export default function SchoolBookLogo({ title, studentClass, className = "" }: { title: string; studentClass: number | string | null | undefined; className?: string }) {
  const style = bookLogoStyle(title, studentClass);
  const id = `book-${style.hue}-${style.accentHue}-${style.pattern}`;
  const main = `hsl(${style.hue} 72% 46%)`;
  const deep = `hsl(${style.hue} 70% 24%)`;
  const accent = `hsl(${style.accentHue} 85% 62%)`;
  return (
    <svg viewBox="0 0 160 213" role="img" aria-label={`${title} বইয়ের লোগো`} className={className} data-book-logo={id}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={main} /><stop offset="1" stopColor={deep} /></linearGradient>
        <clipPath id={`${id}-clip`}><rect width="160" height="213" rx="14" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="160" height="213" fill={`url(#${id})`} />
        <g opacity="0.22"><Pattern kind={style.pattern} color="white" /></g>
        <rect x="0" y="0" width="12" height="213" fill={deep} opacity="0.55" />
      </g>
      <g transform={`rotate(${style.tilt} 86 92)`}>
        <circle cx="86" cy="92" r="40" fill={accent} opacity="0.95" />
        <text x="86" y="106" textAnchor="middle" fontSize="38" fontWeight="800" fill={deep}>{style.symbol}</text>
      </g>
      <rect x="106" y="12" width="44" height="26" rx="13" fill="white" opacity="0.92" />
      <text x="128" y="30" textAnchor="middle" fontSize="13" fontWeight="800" fill={deep}>{`Class ${studentClass ?? ""}`.trim().replace("Class ", "C-")}</text>
      <text x="86" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="white">{title.length > 18 ? `${title.slice(0, 17)}…` : title}</text>
      <text x="86" y="190" textAnchor="middle" fontSize="8" fill="white" opacity="0.8">SSC MASTER AI · ২০২৬</text>
    </svg>
  );
}
