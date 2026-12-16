import { ArrowLeft, Award, BookOpen, Code2, ExternalLink, Lightbulb, MapPin, Quote, Sparkles, Target, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { parseFounderProfile } from "@/lib/founderProfile";

export default function FounderPage() {
  const navigate = useNavigate();
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["founder-profile"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase.from("founder_profile").select("content").eq("id", "main").eq("published", true).maybeSingle();
      if (queryError) throw queryError;
      return parseFounderProfile(data?.content);
    },
  });

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="About-এ ফিরে যাও" onClick={() => navigate("/profile/about")} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">About Us</p><h1 className="text-lg font-bold text-primary-foreground">Meet Our Founder</h1></div>
      <UserRound className="ml-auto h-5 w-5 text-primary-foreground" />
    </header>
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-28 sm:px-6">
      {isLoading ? <p role="status" className="border-y border-border py-8 text-center text-sm text-muted-foreground">Founder Profile লোড হচ্ছে…</p> : error || !profile ? <p role="alert" className="border-y border-border py-8 text-center text-sm text-muted-foreground">প্রকাশিত Founder Profile এখন পাওয়া যাচ্ছে না।</p> : <>
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="gradient-hero p-6 sm:p-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-primary-foreground/25 bg-primary-foreground/10 text-3xl font-black text-primary-foreground shadow-elevated" aria-label="Safi Shekh monogram">SS</div>
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/75">{profile.title}</p><h2 className="mt-2 text-3xl font-black text-primary-foreground">{profile.name}</h2><p className="mt-1 text-lg font-semibold text-primary-foreground/90">{profile.banglaName}</p><p className="mt-2 text-sm text-primary-foreground/80">{profile.position}</p></div>
            </div>
          </div>
          <div className="grid gap-3 p-5 text-xs sm:grid-cols-3 sm:p-6">
            <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 text-primary" />{profile.location}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><Sparkles className="h-4 w-4 text-primary" />{profile.industry}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><Award className="h-4 w-4 text-primary" />{profile.country}</p>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6" aria-labelledby="founder-biography"><h2 id="founder-biography" className="flex items-center gap-2 text-lg font-bold"><BookOpen className="h-5 w-5 text-primary" />About Safi Shekh</h2><p className="mt-4 whitespace-pre-line text-sm leading-8 text-muted-foreground">{profile.biography}</p></section>

        <section className="grid gap-4 md:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-5 shadow-card"><Target className="h-6 w-6 text-primary" /><h2 className="mt-3 font-bold">Our Vision</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{profile.vision}</p></article>
          <article className="rounded-xl border border-border bg-card p-5 shadow-card"><Lightbulb className="h-6 w-6 text-primary" /><h2 className="mt-3 font-bold">Our Mission</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{profile.mission}</p></article>
        </section>

        {profile.interests.length > 0 && <section className="space-y-3"><h2 className="text-lg font-bold">Professional Interests</h2><p className="text-xs text-muted-foreground">আগ্রহ ও কাজের ক্ষেত্র; যাচাইকৃত certification হিসেবে নয়।</p><div className="flex flex-wrap gap-2">{profile.interests.map((item) => <span key={item} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium">{item}</span>)}</div></section>}

        <section className="space-y-4" aria-labelledby="founder-projects"><div><h2 id="founder-projects" className="flex items-center gap-2 text-lg font-bold"><Code2 className="h-5 w-5 text-primary" />Projects & Products</h2><p className="mt-1 text-xs text-muted-foreground">Concept ও creative project-গুলোকে launched product হিসেবে দেখানো হয়নি।</p></div><div className="grid gap-3 sm:grid-cols-2">{profile.projects.map((project) => <article key={project.name} className="rounded-xl border border-border bg-card p-4 shadow-card"><div className="flex items-start justify-between gap-3"><h3 className="font-bold">{project.name}</h3><span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">{project.status}</span></div><p className="mt-2 text-xs leading-6 text-muted-foreground">{project.description}</p></article>)}</div></section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6"><h2 className="text-lg font-bold">SSC Master AI Development Journey</h2><p className="mt-1 text-[10px] text-muted-foreground">Owner-supplied journey notes; independently verified financial claim নয়।</p><dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">{([["Platform",profile.journey.platform],["Development Credits",profile.journey.credits],["Estimated Value",profile.journey.estimatedValue],["Development Period",profile.journey.period],["Category",profile.journey.category],["Target Audience",profile.journey.audience],["Primary Market",profile.journey.market]] as const).filter(([,value]) => value).map(([label,value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-bold">{value}</dd></div>)}</dl></section>

        <blockquote className="rounded-xl border-l-4 border-primary bg-card p-5 shadow-card"><Quote className="h-6 w-6 text-primary" /><p className="mt-3 whitespace-pre-line text-sm leading-8 text-muted-foreground">{profile.message}</p><footer className="mt-3 text-xs font-bold">— {profile.name}</footer></blockquote>
        <Button type="button" variant="outline" onClick={() => navigate("/community")} className="w-full"><ExternalLink className="h-4 w-4" />SSC Master AI Official Community Links</Button>
      </>}
    </main>
  </AppLayout>;
}
