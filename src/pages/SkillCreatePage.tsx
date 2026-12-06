import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, CalendarDays, Download, ExternalLink, FileText, Loader2, Megaphone, Save, ShieldCheck, Sparkles, WandSparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useTrial } from "@/contexts/TrialContext";
import { skillPath, type SkillDefinition } from "@/data/skillRegistry";
import { useSkillById } from "@/hooks/useSkillCatalog";
import { loadSkillProjects, markSkillLastOpenedScreen, saveSkillProject, type SavedSkillProject, type SkillProjectDocument } from "@/lib/skillWorkspace";
import GraphicsStudio from "@/components/skills/GraphicsStudio";
import VideoStudioPage from "@/pages/VideoStudioPage";
import type { Json } from "@/integrations/supabase/types";

const usesGraphicsCanvas = (skill: SkillDefinition) => skill.workspaceKind === "design" && !/ui\/ux/i.test(skill.name);

const initialDocument = (skill: SkillDefinition): SkillProjectDocument => ({
  title: `${skill.name} — নতুন প্রকল্প`,
  brief: "এই কাজটির উদ্দেশ্য ও কার জন্য তৈরি তা লিখো।",
  content: skill.workspaceProfile.primaryStarter,
  secondaryContent: skill.workspaceProfile.secondaryStarter,
  checklist: [],
  settings: { palette: "sky", budget: "1000", costs: "150", ...(skill.id === "vibe-coding" ? { projectType: "Web application", frontend: "React + Tailwind", backend: "Lovable Cloud", database: "PostgreSQL", authentication: "Required", aiIntegration: "Optional" } : {}) },
  graphicsCanvas: null,
});

const textField = (value: Json | undefined) => typeof value === "string" ? value : "";
const jsonDocument = (value: Json, fallback: SkillProjectDocument): SkillProjectDocument => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fallback;
  const record = value as { [key: string]: Json | undefined };
  const checklist = Array.isArray(record.checklist) ? record.checklist.filter((item): item is string => typeof item === "string") : [];
  const settings = record.settings && typeof record.settings === "object" && !Array.isArray(record.settings)
    ? Object.entries(record.settings).reduce<Record<string, string>>((result, [key, item]) => { if (typeof item === "string") result[key] = item; return result; }, {})
    : fallback.settings;
  return {
    title: textField(record.title) || fallback.title,
    brief: textField(record.brief),
    content: textField(record.content),
    secondaryContent: textField(record.secondaryContent),
    checklist,
    settings,
    graphicsCanvas: record.graphicsCanvas ?? null,
  };
};

const SkillCreatePage = () => {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { requireAccess, trialLoading } = useTrial();
  const { skill, loading: catalogLoading } = useSkillById(skillId);
  const [document, setDocument] = useState<SkillProjectDocument>(() => skill ? initialDocument(skill) : { title: "নতুন প্রকল্প", brief: "", content: "", secondaryContent: "", checklist: [], settings: {} });
  const [projects, setProjects] = useState<SavedSkillProject[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const graphicsCanvasRef = useRef<Json | null>(null);
  const [canvasRevision, setCanvasRevision] = useState(0);
  const [canvasHydrating, setCanvasHydrating] = useState(true);

  useEffect(() => {
    if (catalogLoading || trialLoading) return;
    if (!skill || !requireAccess()) {
      navigate("/skills-hub", { replace: true });
      return;
    }
    let cancelled = false;
    setDocument(initialDocument(skill));
    setProjects([]);
    setProjectId(null);
    graphicsCanvasRef.current = null;
    setCanvasRevision((revision) => revision + 1);
    setCanvasHydrating(usesGraphicsCanvas(skill));
    setLoading(true);
    if (!user) {
      setLoading(false);
      return () => { cancelled = true; };
    }
    void markSkillLastOpenedScreen(user.id, skill.id, "create").catch(() => {
      if (!cancelled) toast({ title: "শেষ খোলা Skill সংরক্ষিত হয়নি", description: "প্রকল্প তৈরি করা যাবে; পরে আবার চেষ্টা করো।" });
    });
    void loadSkillProjects(user.id, skill.id).then((savedProjects) => {
      if (cancelled) return;
      setProjects(savedProjects);
      const recent = savedProjects[0];
      if (recent) {
        const restored = jsonDocument(recent.project_data, initialDocument(skill));
        setProjectId(recent.id);
        setDocument(restored);
        graphicsCanvasRef.current = restored.graphicsCanvas ?? null;
        setCanvasRevision((revision) => revision + 1);
      }
    }).catch(() => {
      if (!cancelled) toast({ title: "প্রকল্প লোড হয়নি", description: "পরে আবার চেষ্টা করো।", variant: "destructive" });
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [catalogLoading, navigate, requireAccess, skill, toast, trialLoading, user]);

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const updateDocument = (key: "title" | "brief" | "content" | "secondaryContent", value: string) => {
    setDocument((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (!skill || !user) {
      toast({ title: "সংরক্ষণ করতে sign in করো", description: "তৈরি করার কাজ এই ডিভাইসে চালিয়ে যেতে পারো।" });
      return;
    }
    setSaving(true);
    try {
      const documentToSave = usesGraphicsCanvas(skill)
        ? { ...document, graphicsCanvas: graphicsCanvasRef.current ?? document.graphicsCanvas ?? null }
        : document;
      setDocument(documentToSave);
      const saved = await saveSkillProject(user.id, skill.id, skill.workspaceKind, projectId, documentToSave);
      setProjectId(saved.id);
      setProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      toast({ title: "প্রকল্প সংরক্ষিত", description: "শুধু তোমার account থেকেই এটি দেখা যাবে।" });
    } catch {
      toast({ title: "প্রকল্প সংরক্ষণ হয়নি", description: "সংযোগ পরীক্ষা করে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const exportProject = () => {
    if (!skill) return;
    const profile = skill.workspaceProfile;
    const isHtml = profile.previewMode === "html";
    const isSourceFile = ["py", "js", "jsx", "sql", "ts", "tsx"].includes(profile.exportExtension);
    const isMarkdown = profile.exportExtension === "md";
    const content = isHtml
      ? `<!doctype html>\n<html lang="bn">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>\n${document.secondaryContent}\n</style>\n</head>\n<body>\n${document.content}\n</body>\n</html>`
      : isSourceFile
        ? document.content
        : isMarkdown
          ? `# ${document.title}\n\n${document.brief}\n\n## ${profile.primaryLabel}\n\n${document.content}\n\n## ${profile.secondaryLabel}\n\n${document.secondaryContent}\n`
          : JSON.stringify({ skill: skill.name, workspace: skill.workspaceLabel, ...document }, null, 2);
    const mimeType = isHtml ? "text/html;charset=utf-8" : isSourceFile || isMarkdown ? "text/plain;charset=utf-8" : "application/json;charset=utf-8";
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = `${skill.id}-project.${profile.exportExtension}`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const chooseProject = (id: string) => {
    const selected = projects.find((project) => project.id === id);
    if (!selected || !skill) return;
    const restored = jsonDocument(selected.project_data, initialDocument(skill));
    setProjectId(selected.id);
    setDocument(restored);
    graphicsCanvasRef.current = restored.graphicsCanvas ?? null;
    setCanvasRevision((revision) => revision + 1);
    setCanvasHydrating(usesGraphicsCanvas(skill));
  };

  const startNewProject = () => {
    if (!skill) return;
    setProjectId(null);
    setDocument(initialDocument(skill));
    graphicsCanvasRef.current = null;
    setCanvasRevision((revision) => revision + 1);
    setCanvasHydrating(usesGraphicsCanvas(skill));
  };

  const toggleChecklist = (item: string) => {
    setDocument((current) => ({ ...current, checklist: current.checklist.includes(item) ? current.checklist.filter((value) => value !== item) : [...current.checklist, item] }));
  };

  const updateSetting = (key: string, value: string) => {
    setDocument((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));
  };

  const isVibeCoding = /vibe coding/i.test(skill.name);
  const isUiUxWorkspace = /ui\/ux/i.test(skill.name);
  const isMotionGraphics = /motion graphics|2d animation/i.test(skill.name);
  const isDataAnalysis = /data analysis|excel|spreadsheet/i.test(skill.name);
  const isEcommerce = /e-commerce/i.test(skill.name);
  const isAffiliateWorkspace = /affiliate marketing/i.test(skill.name);
  const isSeoWorkspace = /digital marketing|online marketing|seo/i.test(skill.name);
  const isMobileApp = /mobile app development/i.test(skill.name);
  const requestVibePlan = () => {
    const settings = document.settings;
    const prompt = [
      "আমি Vibe Coding Project Builder-এ একটি প্রকল্প পরিকল্পনা করছি। বাংলায় ধাপে ধাপে নিরাপদ build plan দাও; code execute বা deploy করো না।",
      `Project: ${document.title}`,
      `Idea and audience: ${document.brief}`,
      `Type: ${settings.projectType ?? "Web application"}`,
      `Frontend: ${settings.frontend ?? "Not selected"}`,
      `Backend: ${settings.backend ?? "Not selected"}`,
      `Database: ${settings.database ?? "Not selected"}`,
      `Authentication: ${settings.authentication ?? "Not selected"}`,
      `AI integration: ${settings.aiIntegration ?? "Not selected"}`,
      `Requirements: ${document.content}`,
      `Current plan and tests: ${document.secondaryContent}`,
      "Include user flow, architecture boundaries, data ownership/permissions, milestones, concrete tests, deployment checks, and risks. Never request secrets or passwords.",
    ].join("\n\n");
    navigate(`/chat?mode=ask&q=${encodeURIComponent(prompt)}`);
  };

  const previewHtml = useMemo(() => {
    const css = document.secondaryContent.replace(/<\/style/gi, "<\\/style");
    const html = document.content || "<main><h1>আমার প্রথম page</h1><p>নিজের লেখা এখানে preview হবে।</p></main>";
    return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline';"><style>body{font-family:system-ui,sans-serif;padding:1rem;color:inherit}${css}</style></head><body>${html}</body></html>`;
  }, [document.content, document.secondaryContent]);

  if (!skill) return catalogLoading ? <AppLayout wide><div role="status" className="grid min-h-40 place-items-center text-xs text-muted-foreground">Skill লোড হচ্ছে…</div></AppLayout> : null;
  if (skill.id === "video-editing") return <VideoStudioPage />;
  const { primaryLabel, secondaryLabel } = skill.workspaceProfile;
  const wordCount = document.content.trim() ? document.content.trim().split(/\s+/).length : 0;
  const budget = Number(document.settings.budget ?? 0);
  const costs = Number(document.settings.costs ?? 0);
  const balance = Number.isFinite(budget - costs) ? budget - costs : 0;
  const checklistItems = skill.workspaceProfile.checklist;
  const isMarketingWorkspace = skill.categoryKey === "digital_marketing" || /marketing|affiliate|seo|brand/i.test(skill.name);
  const impressions = Math.max(0, Number(document.settings.impressions ?? 0) || 0);
  const clicks = Math.max(0, Number(document.settings.clicks ?? 0) || 0);
  const conversions = Math.max(0, Number(document.settings.conversions ?? 0) || 0);
  const salesCount = Math.max(0, Number(document.settings.salesCount ?? 0) || 0);
  const commissionPerSale = Math.max(0, Number(document.settings.commissionPerSale ?? 0) || 0);
  const affiliateCommission = salesCount * commissionPerSale;
  const sampleA = Number(document.settings.sampleA ?? 0) || 0;
  const sampleB = Number(document.settings.sampleB ?? 0) || 0;
  const sampleC = Number(document.settings.sampleC ?? 0) || 0;
  const sampleTotal = sampleA + sampleB + sampleC;
  const sampleAverage = sampleTotal / 3;
  const clickRate = impressions > 0 ? `${((clicks / impressions) * 100).toFixed(2)}%` : "—";
  const conversionRate = clicks > 0 ? `${((conversions / clicks) * 100).toFixed(2)}%` : "—";

  return (
    <AppLayout wide>
      <header className={skill.workspaceKind === "design" ? "border-b-2 border-skill-cyan bg-background px-5 pb-6 pt-6" : "gradient-hero rounded-b-2xl px-5 pb-7 pt-6"}>
        <Button type="button" variant="ghost" onClick={() => navigate(skillPath(skill))} className={`mb-3 h-8 gap-1 px-2 ${skill.workspaceKind === "design" ? "text-primary" : "text-primary-foreground/90"}`}>
          <ArrowLeft className="h-4 w-4" /> {skill.name}
        </Button>
        <p className={`text-[10px] ${skill.workspaceKind === "design" ? "text-muted-foreground" : "text-primary-foreground/75"}`}>{skill.category}</p>
        <h1 className={`mt-1 text-lg font-bold ${skill.workspaceKind === "design" ? "text-foreground" : "text-primary-foreground"}`}>{skill.icon} {skill.name} · {isVibeCoding ? "Create Yourself" : "নিজে বানাও"}</h1>
        <p className={`mt-1 text-[11px] ${skill.workspaceKind === "design" ? "text-primary" : "text-primary-foreground/85"}`}>{skill.workspaceLabel}</p>
      </header>

      <main className="space-y-4 px-4 pb-24 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => void save()} disabled={saving || loading || (skill.workspaceKind === "design" && canvasHydrating)} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} সংরক্ষণ
          </Button>
          {!usesGraphicsCanvas(skill) && <Button type="button" variant="outline" onClick={exportProject} className="gap-2"><Download className="h-4 w-4" /> Export</Button>}
          <Button type="button" variant="outline" onClick={isVibeCoding ? requestVibePlan : () => navigate(`/chat?mode=ask&q=${encodeURIComponent(`${skill.name} project planning — আমাকে ধাপে ধাপে সাহায্য করো।`)}`)} className="gap-2"><Sparkles className="h-4 w-4" />{isVibeCoding ? "AI দিয়ে build plan" : "AI Assistant"}</Button>
          {skill.workspaceKind === "design" && skill.name.toLowerCase().includes("image") && <Button type="button" variant="outline" onClick={() => navigate("/image-create")} className="gap-2"><WandSparkles className="h-4 w-4" /> ছবি তৈরি</Button>}
          {skill.workspaceKind === "code" && skill.name.toLowerCase().includes("ai coder") && <Button type="button" variant="outline" onClick={() => navigate("/coder")} className="gap-2"><ExternalLink className="h-4 w-4" /> AI Coder</Button>}
          {user && <Button type="button" variant="outline" onClick={startNewProject} className="gap-2"><FileText className="h-4 w-4" /> নতুন প্রকল্প</Button>}
          {projects.length > 0 && (
            <select aria-label="সংরক্ষিত প্রকল্প খুলুন" value={projectId ?? ""} onChange={(event) => chooseProject(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-border bg-card px-2 text-[11px] text-foreground">
              <option value="">সংরক্ষিত প্রকল্প বেছে নাও</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
          )}
        </div>

        {loading && <p className="flex items-center gap-2 text-[11px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />সংরক্ষিত প্রকল্প দেখা হচ্ছে...</p>}
        {!user && <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-[10px] text-muted-foreground">এখন তৈরি করা যাবে; account-এ সংরক্ষণ করতে sign in করো।</p>}

        {usesGraphicsCanvas(skill) ? (
          <div className="space-y-4">
            <section className="grid gap-3 border-b border-border py-3 sm:grid-cols-2">
              <Input value={document.title} onChange={(event) => updateDocument("title", event.target.value)} aria-label="প্রকল্পের নাম" placeholder="প্রকল্পের নাম" />
              <Textarea value={document.brief} onChange={(event) => updateDocument("brief", event.target.value)} aria-label="প্রকল্পের উদ্দেশ্য" placeholder="কাজের উদ্দেশ্য ও audience" rows={2} />
            </section>
            <GraphicsStudio
              skill={skill}
              userId={user?.id ?? null}
              canvasJson={document.graphicsCanvas ?? null}
              legacyText={document.content}
              legacySecondaryText={document.secondaryContent}
              canvasRevision={canvasRevision}
              projectLoading={loading}
              onCanvasLoadingChange={setCanvasHydrating}
              onCanvasChange={(value) => { graphicsCanvasRef.current = value; }}
            />
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /><h2 className="text-xs font-bold text-foreground">কাজের পরিচয়</h2></div>
          <Input value={document.title} onChange={(event) => updateDocument("title", event.target.value)} aria-label="প্রকল্পের নাম" placeholder="প্রকল্পের নাম" />
          <Textarea value={document.brief} onChange={(event) => updateDocument("brief", event.target.value)} aria-label="প্রকল্পের উদ্দেশ্য" placeholder="কাজের উদ্দেশ্য ও audience" rows={2} />
          <div className="flex flex-wrap gap-1.5">{skill.tools.map((tool) => <span key={tool} className="rounded-md bg-secondary px-2 py-1 text-[9px] text-secondary-foreground">{tool}</span>)}</div>
        </section>

        {isVibeCoding && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-foreground">Vibe Coding Project Builder</h2><p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Project-এর ধাপ, technology choice ও test plan সাজাও। এখানে arbitrary code execute বা deploy হয় না।</p></div><Sparkles className="h-5 w-5 shrink-0 text-primary" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">Project type
                <Select value={document.settings.projectType ?? "Web application"} onValueChange={(value) => updateSetting("projectType", value)}><SelectTrigger aria-label="Project type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Web application">Web application</SelectItem><SelectItem value="Mobile web app">Mobile web app</SelectItem><SelectItem value="Education platform">Education platform</SelectItem><SelectItem value="AI assistant">AI assistant</SelectItem><SelectItem value="Portfolio or SaaS">Portfolio or SaaS</SelectItem><SelectItem value="E-commerce">E-commerce</SelectItem></SelectContent></Select>
              </label>
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">Frontend<Input value={document.settings.frontend ?? ""} onChange={(event) => updateSetting("frontend", event.target.value)} aria-label="Frontend choice" maxLength={100} /></label>
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">Backend<Input value={document.settings.backend ?? ""} onChange={(event) => updateSetting("backend", event.target.value)} aria-label="Backend choice" maxLength={100} /></label>
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">Database<Input value={document.settings.database ?? ""} onChange={(event) => updateSetting("database", event.target.value)} aria-label="Database choice" maxLength={100} /></label>
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">Authentication<Input value={document.settings.authentication ?? ""} onChange={(event) => updateSetting("authentication", event.target.value)} aria-label="Authentication choice" maxLength={100} /></label>
              <label className="space-y-1.5 text-[10px] font-medium text-foreground">AI integration<Input value={document.settings.aiIntegration ?? ""} onChange={(event) => updateSetting("aiIntegration", event.target.value)} aria-label="AI integration choice" maxLength={100} /></label>
            </div>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label="Project requirements" placeholder="User, feature, required screens, constraints ও acceptance criteria" rows={6} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label="Build plan and tests" placeholder="Milestones, permissions, test cases ও deployment checklist" rows={6} />
            <div className="border-y border-border py-3"><h3 className="text-[10px] font-bold text-foreground">Project preview</h3><dl className="mt-2 grid grid-cols-2 gap-2 text-[10px]"><dt className="text-muted-foreground">Type</dt><dd className="break-words text-foreground">{document.settings.projectType}</dd><dt className="text-muted-foreground">Frontend</dt><dd className="break-words text-foreground">{document.settings.frontend}</dd><dt className="text-muted-foreground">Backend</dt><dd className="break-words text-foreground">{document.settings.backend}</dd><dt className="text-muted-foreground">Data</dt><dd className="break-words text-foreground">{document.settings.database}</dd></dl><p className="mt-2 whitespace-pre-wrap break-words text-[10px] leading-relaxed text-muted-foreground">{document.secondaryContent || "Build plan ও test notes এখানে দেখা যাবে।"}</p></div>
            <Button type="button" onClick={requestVibePlan} className="gap-2"><Sparkles className="h-4 w-4" />AI দিয়ে plan তৈরি করো</Button>
          </section>
        )}

        {isUiUxWorkspace && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">UI Wireframe Builder</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[10px] text-muted-foreground">Screen title<Input value={document.settings.screenTitle ?? document.title} onChange={(event) => updateSetting("screenTitle", event.target.value)} aria-label="Screen title" maxLength={70} /></label>
              <label className="space-y-1 text-[10px] text-muted-foreground">Primary action<Input value={document.settings.primaryAction ?? "চালিয়ে যাও"} onChange={(event) => updateSetting("primaryAction", event.target.value)} aria-label="Primary action" maxLength={40} /></label>
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.8fr)]">
              <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label="Screen elements and states" placeholder="Header, input, button, loading/empty/error state" rows={5} />
              <div className="mobile-app-preview-frame" aria-label="Wireframe preview">
                <p className="text-[10px] font-semibold text-muted-foreground">SCREEN PREVIEW</p>
                <h3 className="mt-3 break-words text-base font-bold text-foreground">{document.settings.screenTitle || document.title || "তোমার screen"}</h3>
                <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{document.brief || "ব্যবহারকারীর কাজ এখানে দেখা যাবে।"}</p>
                <div className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">{document.secondaryContent.split("\n").filter(Boolean).slice(0, 3).join(" · ") || "Screen elements"}</div>
                <div className="mt-4 rounded-md bg-primary/10 px-3 py-2 text-center text-xs font-semibold text-primary">{document.settings.primaryAction || "চালিয়ে যাও"}</div>
              </div>
            </div>
          </section>
        )}

        {isMotionGraphics && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">Keyframe Motion Studio</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[10px] text-muted-foreground">Animated title<Input value={document.settings.motionTitle ?? document.title} onChange={(event) => updateSetting("motionTitle", event.target.value)} aria-label="Animated title" maxLength={80} /></label>
              <label className="space-y-1 text-[10px] text-muted-foreground">Duration (seconds)<Input type="number" min="1" max="30" value={document.settings.motionDuration ?? "3"} onChange={(event) => updateSetting("motionDuration", event.target.value)} aria-label="Motion duration" /></label>
            </div>
            <div className="motion-workspace-preview"><span>{document.settings.motionTitle || document.title || "Motion preview"}</span></div>
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label="Keyframe timeline notes" placeholder="0s — start · 1s — transition · 3s — end; easing ও loop notes" rows={4} />
            <p className="text-[10px] text-muted-foreground">এটি timeline planning ও preview; video render বা export নয়।</p>
          </section>
        )}

        {skill.workspaceKind === "code" && !isVibeCoding && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">{skill.workspaceLabel}</h2>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder={primaryLabel} rows={10} className="font-mono text-[11px]" />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder={secondaryLabel} rows={5} className="font-mono text-[11px]" />
            {skill.workspaceProfile.previewMode === "html" ? (
              <div>
                <p className="mb-2 text-[10px] font-semibold text-muted-foreground">HTML preview · script ও বাইরের resource বন্ধ</p>
                <iframe title={`${skill.name} static preview`} srcDoc={previewHtml} sandbox="" className="h-56 w-full rounded-md border border-border bg-background" />
              </div>
            ) : (
              <p className="rounded-md bg-muted/50 p-3 text-[10px] leading-relaxed text-muted-foreground">এই editor code execute করে না। Expected output ও test notes লিখে নিজে যাচাই করো; বাস্তব application data এখানে চলে না।</p>
            )}
            {isMobileApp && <div className="mobile-app-preview-frame mx-auto w-full max-w-xs"><p className="text-[10px] font-semibold text-muted-foreground">APP FLOW PREVIEW · SIMULATED</p><h3 className="mt-3 break-words text-base font-bold text-foreground">{document.title || "নতুন app"}</h3><p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{document.brief || "প্রথম screen ও user goal-এর সংক্ষিপ্ত preview"}</p><p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">{document.secondaryContent || "Navigation, screen states এবং permission notes"}</p></div>}
          </section>
        )}

        {skill.workspaceKind === "content" && !isMarketingWorkspace && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">{skill.categoryKey === "language" || /english|language|speaking|grammar/i.test(skill.name) ? "Language practice" : "Content editor"}</h2>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder={skill.categoryKey === "language" ? "আজকের phrase বা সংলাপ লেখো" : primaryLabel} rows={7} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder={secondaryLabel} rows={4} />
            <p className="text-right text-[10px] text-muted-foreground">{wordCount}টি শব্দ</p>
            <div className="rounded-md bg-muted/50 p-3"><p className="text-[10px] font-semibold text-foreground">Preview</p><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{document.content || "তোমার লেখা এখানে দেখা যাবে।"}</p></div>
          </section>
        )}

        {skill.workspaceKind === "finance" && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">{isEcommerce ? "Store & Profit Planner · sample figures" : /trading/i.test(skill.name) ? "Paper practice · কাল্পনিক সংখ্যা" : "Practice ledger · কাল্পনিক সংখ্যা"}</h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-muted-foreground">{isEcommerce ? "নমুনা বিক্রয়মূল্য" : "নমুনা budget"} <Input type="number" min="0" value={document.settings.budget ?? "0"} onChange={(event) => updateSetting("budget", event.target.value)} /></label>
              <label className="space-y-1 text-[10px] text-muted-foreground">{isEcommerce ? "পণ্য ও delivery খরচ" : "নমুনা খরচ"} <Input type="number" min="0" value={document.settings.costs ?? "0"} onChange={(event) => updateSetting("costs", event.target.value)} /></label>
            </div>
            <p className="rounded-md bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground">{isEcommerce ? "নমুনা লাভ/ক্ষতি" : "অবশিষ্ট"}: ৳{balance.toLocaleString("bn-BD")}</p>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder="কী scenario যাচাই করছ" rows={3} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder={secondaryLabel} rows={3} />
            <p className="text-[10px] leading-relaxed text-muted-foreground">এটি শুধু শিক্ষামূলক অনুশীলন; কোনো real money, bank account বা broker সংযোগ নেই।</p>
          </section>
        )}

        {skill.workspaceKind === "cyber" && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="flex items-center gap-2 text-xs font-bold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> Defensive safety lab</h2>
            <div className="rounded-md border border-border bg-muted/50 p-3 text-[11px] leading-relaxed text-foreground">নমুনা সতর্কবার্তা: “আপনার account যাচাই দরকার—অপরিচিত link-এ না গিয়ে official app খুলে status দেখুন।”</div>
            <p className="text-[10px] text-muted-foreground">বাস্তব password বা login তথ্য এখানে লিখবে না।</p>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder="শুধু defensive observation লিখো" rows={4} />
          </section>
        )}

        {skill.workspaceKind === "media" && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">Storyboard & timeline</h2>
            <label className="block rounded-md border border-dashed border-border p-3 text-center text-[11px] text-muted-foreground">এই ডিভাইসের ভিডিও preview করো
              <input type="file" accept="video/*" className="mt-2 block w-full text-[10px]" onChange={(event) => { const file = event.target.files?.[0]; if (file) setVideoUrl(URL.createObjectURL(file)); }} />
            </label>
            {videoUrl && <video controls src={videoUrl} className="max-h-64 w-full rounded-md bg-muted" />}
            <p className="text-[10px] leading-relaxed text-muted-foreground">এই ভিডিও শুধু এই ডিভাইসের preview; account-এ upload বা প্রকল্পে সংরক্ষণ হয় না।</p>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder="Shot 1 — দৃশ্য ও voiceover" rows={6} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder="সময়, caption ও playlist notes" rows={4} />
          </section>
        )}

        {isDataAnalysis && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">Interactive Spreadsheet Lab · sample values</h2>
            <div className="grid grid-cols-3 gap-2">
              {(["sampleA", "sampleB", "sampleC"] as const).map((key, index) => <label key={key} className="space-y-1 text-[10px] text-muted-foreground">Cell {String.fromCharCode(65 + index)}<Input type="number" value={document.settings[key] ?? "0"} onChange={(event) => updateSetting(key, event.target.value)} aria-label={`Sample cell ${String.fromCharCode(65 + index)}`} /></label>)}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border py-3 text-xs"><p><span className="text-muted-foreground">SUM</span> <strong className="ml-1 text-foreground">{sampleTotal.toLocaleString("bn-BD")}</strong></p><p><span className="text-muted-foreground">AVERAGE</span> <strong className="ml-1 text-foreground">{sampleAverage.toLocaleString("bn-BD", { maximumFractionDigits: 2 })}</strong></p></div>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label="Spreadsheet question and notes" placeholder="কোন প্রশ্নের উত্তর খুঁজছ? Formula বা chart note এখানে রাখো।" rows={4} />
            <p className="text-[10px] text-muted-foreground">শুধু নমুনা সংখ্যা—বাস্তব sheet বা ব্যবসার তথ্য সংযুক্ত নয়।</p>
          </section>
        )}

        {isSeoWorkspace && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">SEO Audit & Keyword Workspace</h2>
            <Input value={document.settings.metaTitle ?? ""} onChange={(event) => updateSetting("metaTitle", event.target.value)} aria-label="Page title draft" placeholder="Page title draft" maxLength={100} />
            <Textarea value={document.settings.metaDescription ?? ""} onChange={(event) => updateSetting("metaDescription", event.target.value)} aria-label="Meta description draft" placeholder="Page description draft" rows={3} maxLength={320} />
            <Input value={document.settings.primaryKeyword ?? ""} onChange={(event) => updateSetting("primaryKeyword", event.target.value)} aria-label="Primary keyword" placeholder="Primary keyword" maxLength={100} />
            <p className="text-[10px] text-muted-foreground">Title: {(document.settings.metaTitle ?? "").length} অক্ষর · Description: {(document.settings.metaDescription ?? "").length} অক্ষর · ranking নিশ্চিত নয়</p>
          </section>
        )}

        {skill.workspaceKind === "research" && !isMarketingWorkspace && !isDataAnalysis && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">Evidence & findings desk</h2>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder="প্রশ্ন, উৎস, তারিখ ও evidence" rows={6} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder="Findings, limitation ও পরের প্রশ্ন" rows={5} />
            <div className="rounded-md bg-muted/50 p-3"><p className="text-[10px] font-semibold text-foreground">Research summary</p><p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted-foreground">{document.secondaryContent || "উৎস ও ফল যোগ করলে এখানে তোমার summary দেখা যাবে।"}</p></div>
          </section>
        )}

        {skill.workspaceKind === "prompt" && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="flex items-center gap-2 text-xs font-bold text-foreground"><Sparkles className="h-4 w-4 text-primary" /> Prompt testing bench</h2>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder="কাজ, context, সীমা ও output format" rows={7} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder={secondaryLabel} rows={4} />
            <Button type="button" variant="outline" onClick={() => { void navigator.clipboard.writeText(document.content).then(() => toast({ title: "Prompt কপি হয়েছে" })).catch(() => toast({ title: "কপি করা যায়নি", variant: "destructive" })); }} className="gap-2"><FileText className="h-4 w-4" /> Prompt কপি</Button>
            <p className="text-[10px] leading-relaxed text-muted-foreground">কোনো গোপন তথ্য prompt-এ দিও না; গুরুত্বপূর্ণ output স্বাধীনভাবে যাচাই করো।</p>
          </section>
        )}

        {isMarketingWorkspace && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-3">
            <h2 className="flex items-center gap-2 text-xs font-bold text-foreground"><Megaphone className="h-4 w-4 text-primary" />Campaign planner</h2>
            <div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-[10px] font-medium text-muted-foreground">কাদের কাছে পৌঁছাতে চাও<Input value={document.settings.audience ?? ""} onChange={(event) => updateSetting("audience", event.target.value)} placeholder="যেমন: SSC শিক্ষার্থী" /></label><label className="space-y-1 text-[10px] font-medium text-muted-foreground">Channel<select aria-label="Marketing channel" value={document.settings.channel ?? "facebook"} onChange={(event) => updateSetting("channel", event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-xs text-foreground"><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option><option value="google">Google</option><option value="email">Email</option><option value="other">Other</option></select></label></div>
            <label className="block space-y-1 text-[10px] font-medium text-muted-foreground"><span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />সময়কাল</span><Input value={document.settings.duration ?? "৭ দিন"} onChange={(event) => updateSetting("duration", event.target.value)} placeholder="যেমন: ৭ দিন" /></label>
            <div className="grid gap-3 sm:grid-cols-3"><label className="space-y-1 text-[10px] font-medium text-muted-foreground">Impressions<Input type="number" min="0" max="1000000000" value={document.settings.impressions ?? "0"} onChange={(event) => updateSetting("impressions", event.target.value)} /></label><label className="space-y-1 text-[10px] font-medium text-muted-foreground">Clicks<Input type="number" min="0" max="1000000000" value={document.settings.clicks ?? "0"} onChange={(event) => updateSetting("clicks", event.target.value)} /></label><label className="space-y-1 text-[10px] font-medium text-muted-foreground">Conversions<Input type="number" min="0" max="1000000000" value={document.settings.conversions ?? "0"} onChange={(event) => updateSetting("conversions", event.target.value)} /></label></div>
            <div className="grid grid-cols-2 gap-2 border-y border-border py-3"><div className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /><div><p className="text-[9px] text-muted-foreground">Click-through rate</p><p className="text-sm font-bold text-foreground">{clickRate}</p></div></div><div><p className="text-[9px] text-muted-foreground">Conversion rate</p><p className="text-sm font-bold text-foreground">{conversionRate}</p></div></div>
            {isAffiliateWorkspace && <div className="grid gap-3 border-b border-border pb-3 sm:grid-cols-2"><label className="space-y-1 text-[10px] text-muted-foreground">নমুনা sales<Input type="number" min="0" value={document.settings.salesCount ?? "0"} onChange={(event) => updateSetting("salesCount", event.target.value)} aria-label="Sample affiliate sales" /></label><label className="space-y-1 text-[10px] text-muted-foreground">নমুনা commission per sale<Input type="number" min="0" value={document.settings.commissionPerSale ?? "0"} onChange={(event) => updateSetting("commissionPerSale", event.target.value)} aria-label="Sample commission per sale" /></label><p className="text-xs font-semibold text-foreground sm:col-span-2">আনুমানিক commission: ৳{affiliateCommission.toLocaleString("bn-BD")} · কাল্পনিক হিসাব</p></div>}
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label="Campaign content plan" placeholder="Content calendar, post ideas ও publishing plan" rows={6} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label="Audience analysis and campaign notes" placeholder="Audience insight, campaign goal, test ও next step" rows={4} />
            <p className="text-[9px] leading-relaxed text-muted-foreground">Metrics তুমি নিজে লিখছ; কোনো advertising account বা live campaign সংযুক্ত নেই। সব সংখ্যা ও পরিকল্পনা তোমার project-এ সংরক্ষিত হবে।</p>
          </section>
        )}

        {skill.workspaceKind === "planner" && !isMarketingWorkspace && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-3">
            <h2 className="text-xs font-bold text-foreground">Milestone planner</h2>
            <Textarea value={document.content} onChange={(event) => updateDocument("content", event.target.value)} aria-label={primaryLabel} placeholder={/freelanc|portfolio|business|dropship/i.test(skill.name) ? "কাজ, offer বা product research-এর ধাপ" : primaryLabel} rows={7} />
            <Textarea value={document.secondaryContent} onChange={(event) => updateDocument("secondaryContent", event.target.value)} aria-label={secondaryLabel} placeholder={secondaryLabel} rows={4} />
            <div className="rounded-md bg-muted/50 p-3"><p className="text-[10px] font-semibold text-foreground">Next step</p><p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted-foreground">{document.content || document.brief}</p></div>
          </section>
        )}

        <section className="space-y-2 border-y border-border py-4">
          <h2 className="text-xs font-bold text-foreground">{skill.name} · কাজ যাচাই</h2>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {checklistItems.map((item) => (
              <Button key={item} type="button" variant={document.checklist.includes(item) ? "secondary" : "outline"} aria-pressed={document.checklist.includes(item)} onClick={() => toggleChecklist(item)} className="h-auto min-h-9 justify-start whitespace-normal rounded-md px-2.5 py-2 text-left text-[11px]">
                {document.checklist.includes(item) ? "✓" : "○"} {item}
              </Button>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-3">
          <h2 className="text-xs font-bold text-foreground">এই workspace-এর tools</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">{skill.tools.map((tool) => <div key={tool} className="rounded-md bg-muted/50 p-2 text-[10px] leading-relaxed text-muted-foreground">{tool}</div>)}</div>
        </section>
        </div>
        )}
      </main>
    </AppLayout>
  );
};

export default SkillCreatePage;