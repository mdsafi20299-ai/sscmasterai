import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Award, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMyCertificates } from "@/lib/certificateApi";
import { certificateTypeLabel } from "@/data/certificateSubjects";
import educationIcon from "@/assets/home-icons/education-certificate.png";
import skillIcon from "@/assets/home-icons/skill-certificate.png";

/** Owner-only list of issued certificates shown inside Student Ranking. */
export default function MyCertificatesSection() {
  const navigate = useNavigate();
  const certs = useQuery({ queryKey: ["my-certificates"], queryFn: fetchMyCertificates });
  return (
    <section className="neo-soft space-y-3 rounded-3xl p-4" aria-labelledby="my-certificates-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="my-certificates-title" className="flex items-center gap-2 text-sm font-bold text-foreground"><Award className="h-4 w-4 text-primary" /> My Certificates</h2>
        <Button size="sm" variant="outline" onClick={() => navigate("/certificates/center")}><Plus className="h-3.5 w-3.5" /> নতুন</Button>
      </div>
      {certs.isLoading && <div role="status" className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-primary" /></div>}
      {certs.isError && <p role="alert" className="text-xs text-destructive">সার্টিফিকেট আনা যায়নি।</p>}
      {certs.data?.length === 0 && <p className="text-xs text-muted-foreground">এখনো কোনো সার্টিফিকেট নেই। Certificate Center-এ পরীক্ষা দিয়ে পাস করো।</p>}
      {(["education", "skill"] as const).map((type) => {
        const list = certs.data?.filter((c) => c.certificate_type === type) ?? [];
        if (!list.length) return null;
        return (
          <div key={type} className="space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground">{certificateTypeLabel(type)}</h3>
            {list.map((c) => (
              <button key={c.id} type="button" onClick={() => navigate(`/certificates/view/${encodeURIComponent(c.certificate_code)}`)}
                className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-2 text-left">
                <img src={type === "education" ? educationIcon : skillIcon} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-foreground">{c.subject}</span>
                  <span className="block text-[11px] text-muted-foreground">{new Date(c.issued_at).toLocaleDateString("bn-BD")} · {c.status === "valid" ? "Verified" : "বাতিল"}</span></span>
                <span className="shrink-0 rounded-full bg-primary/15 px-2 py-1 text-xs font-bold text-primary">{c.grade}</span>
              </button>
            ))}
          </div>
        );
      })}
    </section>
  );
}
