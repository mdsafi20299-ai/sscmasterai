import { ArrowLeft, CheckCircle2, LockKeyhole, Plug, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { MCP_SERVER_INFO, MCP_TOOL_CATALOG } from "@/data/mcpCatalog";

export default function McpPluginsPage() {
  const navigate = useNavigate();
  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">Agent integrations</p><h1 className="text-lg font-bold text-primary-foreground">MCP & Plugins</h1></div>
      <Plug className="ml-auto h-5 w-5 text-primary-foreground" />
    </header>
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-28 sm:px-6">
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
        <div className="border-b border-border pb-3"><h2 id="mcp-tools-heading" className="text-sm font-bold">Read-only tools</h2><p className="mt-1 text-xs text-muted-foreground">প্রকাশিত অ্যাপে connector যোগ করার পর উপলভ্য চারটি tool।</p></div>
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
        <p className="mt-1">এই স্ক্রিনে ভুয়া third-party plugin বা installed status দেখানো হয় না। নতুন integration যোগ হলে সেটি একই অ্যাকাউন্ট অনুমতি ও read-only নীতি মেনে এখানে তালিকাভুক্ত হবে।</p>
      </section>
    </main>
  </AppLayout>;
}
