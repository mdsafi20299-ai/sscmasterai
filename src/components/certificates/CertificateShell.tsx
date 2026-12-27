import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import appLogo from "@/assets/ssc-master-ai-logo.svg";

type Props = { title: string; subtitle?: string; children: ReactNode; back?: string; bare?: boolean };

/** Small header with Back button shared by every Certificate screen. */
export default function CertificateShell({ title, subtitle, children, back, bare }: Props) {
  const navigate = useNavigate();
  const body = (
    <div className="min-h-[100dvh] bg-background px-4 pb-28 pt-4 lg:px-10">
      <header className="mx-auto flex max-w-5xl items-center gap-3">
        <Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => (back ? navigate(back) : navigate(-1))} className="neo-soft h-10 w-10 shrink-0 rounded-full">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="truncate text-base font-bold text-foreground">{title}</h1>
          {subtitle && <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>}
        </div>
        <img src={appLogo} alt="SSC Master AI" className="h-10 w-10 shrink-0 rounded-xl shadow" />
      </header>
      <main className="mx-auto mt-6 max-w-5xl">{children}</main>
    </div>
  );
  return bare ? body : <AppLayout>{body}</AppLayout>;
}

type CardProps = { image: string; title: string; description: string; onClick: () => void };
export function CertificateOptionCard({ image, title, description, onClick }: CardProps) {
  return (
    <button type="button" onClick={onClick} className="home-neo-tile group flex w-full min-w-0 items-center gap-4 rounded-2xl p-4 text-left transition-transform hover:-translate-y-0.5 active:scale-[0.98]">
      <img src={image} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-sm transition-transform group-hover:scale-105" />
      <span className="min-w-0">
        <span className="block text-base font-extrabold text-foreground">{title}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}
