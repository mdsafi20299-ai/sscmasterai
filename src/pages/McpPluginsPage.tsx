import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ExternalLink, Globe, Loader2, LockKeyhole, Plug, Search, ShieldCheck, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MCP_SERVER_INFO, MCP_TOOL_CATALOG } from "@/data/mcpCatalog";
import { AI_DIRECTORY, DIRECTORY_CATEGORIES, directoryLetter, filterDirectory, isDirectoryCategory, parseRegistryPage, registryPageUrl } from "@/lib/aiDirectory";

const LETTERS = Array.from(new Set(AI_DIRECTORY.map((entry) => directoryLetter(entry.name)))).sort();
const categoryLabel = (id: string) => DIRECTORY_CATEGORIES.find((category) => category.id === id)?.label ?? id;

export default function McpPluginsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const categoryParam = params.get("cat");
  const category = isDirectoryCategory(categoryParam) ? categoryParam : "all";
  const letter = LETTERS.includes(params.get("az") ?? "") ? params.get("az")! : "";
  const setParam = (key: string, value: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const curated = filterDirectory(AI_DIRECTORY, { query, category, letter });
  const showRegistry = category === "all" || category === "mcp";

  // The registry is asked only after typing pauses, so each keystroke is not a request.
  const [registryQuery, setRegistryQuery] = useState(query);
  useEffect(() => {
    const timer = window.setTimeout(() => setRegistryQuery(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);
  const registry = useInfiniteQuery({
    queryKey: ["mcp-registry", registryQuery],
    enabled: showRegistry,
    initialPageParam: null as string | null,
    staleTime: 5 * 60_000,
    queryFn: async ({ pageParam, signal }) => {
      const response = await fetch(registryPageUrl(registryQuery, pageParam), { signal });
      if (!response.ok) throw new Error(`registry_${response.status}`);
      return parseRegistryPage(await response.json());
    },
    getNextPageParam: (page) => page.nextCursor,
  });
  const seen = new Set<string>();
  const registryServers = (registry.data?.pages ?? []).flatMap((page) => page.servers).filter((server) => !seen.has(server.id) && Boolean(seen.add(server.id)));

  return <AppLayout wide>
    <header className="header-dark border-b border-border px-4 pb-4 pt-5 sm:px-6">
      <div className="flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
        <div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">MCP Server · AI · Website</p><h1 className="text-lg font-bold text-primary-foreground">MCP & Plugins</h1></div>
        <Plug className="ml-auto h-5 w-5 text-primary-foreground" />
      </div>
      <div className="relative mx-auto mt-4 max-w-5xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={query} onChange={(event) => setParam("q", event.target.value)} aria-label="MCP Server, AI বা Website খোঁজো" placeholder="MCP Server, AI বা Website খোঁজো…" className="h-11 rounded-full bg-background pl-9 pr-10 text-foreground" />
        {query && <Button type="button" variant="ghost" size="icon" aria-label="খোঁজা মুছে দাও" onClick={() => setParam("q", "")} className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 rounded-full"><X className="h-4 w-4" /></Button>}
      </div>
    </header>
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-28 sm:px-6">
      <nav aria-label="ধরন" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {DIRECTORY_CATEGORIES.map((item) => <Button key={item.id} type="button" size="sm" variant={category === item.id ? "default" : "outline"} aria-pressed={category === item.id} onClick={() => setParam("cat", item.id === "all" ? "" : item.id)} className="h-8 shrink-0 rounded-full px-3 text-xs">{item.label}</Button>)}
      </nav>
      <nav aria-label="A থেকে Z" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Button type="button" size="sm" variant={letter ? "ghost" : "secondary"} aria-pressed={!letter} onClick={() => setParam("az", "")} className="h-7 shrink-0 px-2 text-[11px]">A–Z</Button>
        {LETTERS.map((item) => <Button key={item} type="button" size="sm" variant={letter === item ? "secondary" : "ghost"} aria-pressed={letter === item} aria-label={`${item} দিয়ে শুরু`} onClick={() => setParam("az", letter === item ? "" : item)} className="h-7 w-7 shrink-0 p-0 text-[11px]">{item}</Button>)}
      </nav>

      <section aria-labelledby="directory-heading" className="space-y-3">
        <div className="border-b border-border pb-3"><h2 id="directory-heading" className="text-sm font-bold">AI, MCP ও Website তালিকা <span className="font-normal text-muted-foreground">· {curated.length}টি</span></h2><p className="mt-1 text-xs text-muted-foreground">নাম অনুযায়ী A–Z সাজানো। প্রতিটি কার্ড সেই সেবার নিজস্ব অফিসিয়াল সাইটে নিয়ে যায়।</p></div>
        {curated.length === 0 ? <p className="border-y border-border py-4 text-xs text-muted-foreground">এই খোঁজে বাছাই করা তালিকায় কিছু মেলেনি।{showRegistry ? " নিচের বিশ্বব্যাপী MCP তালিকা দেখো।" : ""}</p> : <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {curated.map((entry) => <li key={entry.name}><a href={entry.url} target="_blank" rel="noopener noreferrer" className="flex h-full items-start gap-3 rounded-xl border border-border bg-card p-3 shadow-card transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">{entry.name.charAt(0).toUpperCase()}</span>
            <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-sm font-bold">{entry.name}<ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" /></span><span className="mt-0.5 block text-[10px] font-semibold text-primary">{categoryLabel(entry.category)}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{entry.description}</span></span>
          </a></li>)}
        </ul>}
      </section>

      {showRegistry && <section aria-labelledby="registry-heading" className="space-y-3">
        <div className="border-b border-border pb-3"><h2 id="registry-heading" className="flex items-center gap-2 text-sm font-bold"><Globe className="h-4 w-4 text-primary" />বিশ্বের MCP Server · সরাসরি তালিকা</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Official MCP Registry থেকে সরাসরি আনা। তালিকাটি বাইরের প্রকাশকদের লেখা, SSC Master AI এগুলো যাচাই বা ইনস্টল করে না।</p></div>
        {registry.isLoading ? <p role="status" className="flex items-center gap-2 py-3 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />MCP Server খোঁজা হচ্ছে…</p>
          : registry.isError ? <div role="alert" className="space-y-2 border-y border-border py-4 text-xs text-destructive"><p>MCP Registry থেকে তালিকা আনা যায়নি।</p><Button type="button" size="sm" variant="outline" onClick={() => void registry.refetch()}>আবার চেষ্টা করো</Button></div>
          : registryServers.length === 0 ? <p className="border-y border-border py-4 text-xs text-muted-foreground">এই নামে কোনো MCP Server পাওয়া যায়নি।</p>
          : <><ul className="divide-y divide-border border-y border-border" data-testid="mcp-registry-list">
            {registryServers.map((server) => <li key={server.id} className="flex items-start gap-3 py-3">
              <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Plug className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1"><h3 className="text-sm font-bold [overflow-wrap:anywhere]">{server.title}</h3><p className="text-[10px] font-semibold text-primary [overflow-wrap:anywhere]">{server.id}{server.version ? ` · v${server.version}` : ""}{server.remote ? " · remote" : ""}</p>{server.description && <p className="mt-1 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{server.description}</p>}</div>
              {server.link && <Button asChild size="sm" variant="outline" className="h-8 shrink-0 px-2 text-xs"><a href={server.link} target="_blank" rel="noopener noreferrer" aria-label={`${server.title} খোলো`}>খোলো<ExternalLink className="h-3 w-3" /></a></Button>}
            </li>)}
          </ul>
          <div className="flex items-center justify-between gap-3"><p className="text-[11px] text-muted-foreground">{registryServers.length}টি দেখানো হচ্ছে</p>{registry.hasNextPage && <Button type="button" size="sm" variant="outline" disabled={registry.isFetchingNextPage} onClick={() => void registry.fetchNextPage()}>{registry.isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}আরও দেখাও</Button>}</div></>}
      </section>}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Plug className="h-7 w-7" /></span>
          <div><p className="text-xs font-semibold text-primary">{MCP_SERVER_INFO.name} · v{MCP_SERVER_INFO.version}</p><h2 className="mt-1 text-xl font-bold">{MCP_SERVER_INFO.title}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">বাইরের সহায়ক AI-কে তোমার অনুমতিতে নিজের পড়ার তথ্য পড়ার সুযোগ দাও। কোনো tool কিছু বদলায়, মুছে বা প্রকাশ করে না।</p></div>
        </div>
        <div className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-primary" />প্রতিটি সংযোগে OAuth sign-in ও তোমার অনুমোদন লাগে। অন্য কারও তথ্য দেখা যায় না।</p>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />এই তালিকাটি configured tools দেখায়; সংযোগ সফল হয়েছে কি না ব্যবহৃত external assistant-এর connection status দেখবে।</p>
        </div>
      </section>

      <section aria-labelledby="mcp-tools-heading" className="space-y-3">
        <div className="border-b border-border pb-3"><h2 id="mcp-tools-heading" className="text-sm font-bold">SSC Master AI-এর read-only tools</h2><p className="mt-1 text-xs text-muted-foreground">প্রকাশিত অ্যাপে connector যোগ করার পর উপলভ্য চারটি tool।</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {MCP_TOOL_CATALOG.map((tool) => <article key={tool.name} id={tool.name} className="rounded-xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><tool.icon className="h-5 w-5" /></span><div className="min-w-0"><h3 className="font-bold">{tool.title}</h3><p className="mt-0.5 break-all text-[10px] font-semibold text-primary">{tool.name}</p></div></div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{tool.description}</p>
            <p className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-primary" />শুধু নিজের তথ্য · read-only</p>
          </article>)}
        </div>
      </section>

      <section className="border-l-2 border-primary pl-4 text-xs leading-relaxed text-muted-foreground">
        <h2 className="text-sm font-bold text-foreground">Plugin নীতি</h2>
        <p className="mt-1">উপরের AI, Website ও MCP Server শুধু খোঁজার তালিকা; এগুলো এই অ্যাপে ইনস্টল বা সংযুক্ত নয়, তাই কোনো ভুয়া installed status দেখানো হয় না। বাইরের সাইটে নিজের পাসওয়ার্ড বা ব্যক্তিগত তথ্য দেওয়ার আগে অভিভাবক বা শিক্ষকের পরামর্শ নাও।</p>
      </section>
    </main>
  </AppLayout>;
}
