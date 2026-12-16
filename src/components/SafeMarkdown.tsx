import { Children, isValidElement, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import "katex/dist/katex.min.css";
import { Button } from "@/components/ui/button";
import { Check, Copy, Share2 } from "lucide-react";
import { safeMarkdownUrl } from "@/lib/safeMarkdownUrl";
import { cn } from "@/lib/utils";
import { normalizeMathMarkdown } from "@/lib/mathMarkdown";

export const PromptCard = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const body = text.replace(/\n$/, "");
  const firstLine = body.split("\n")[0] ?? "";
  const title = /^#\s+/.test(firstLine) ? firstLine.replace(/^#\s+/, "").trim() : "AI Prompt";
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };
  const sharePrompt = async () => {
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title, text: body }); } catch { /* cancelled */ }
    } else {
      await copyText();
    }
  };
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-primary/30 bg-card shadow-sm" data-testid="prompt-card">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-primary/10 px-3 py-2">
        <span className="min-w-0 truncate text-sm font-semibold text-foreground">{title}</span>
        <div className="flex shrink-0 gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => void copyText()} className="h-7 gap-1 px-2 text-[11px]">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => void sharePrompt()} className="h-7 gap-1 px-2 text-[11px]">
            <Share2 className="h-3.5 w-3.5" />Share
          </Button>
        </div>
      </div>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words px-3 py-3 text-xs leading-relaxed">{body}</pre>
    </div>
  );
};

/** Splits Markdown into plain parts and ```prompt fenced blocks (an unfinished block counts while streaming). */
export const splitPromptBlocks = (markdown: string): { kind: "md" | "prompt"; text: string }[] => {
  const parts: { kind: "md" | "prompt"; text: string }[] = [];
  const re = /```prompt[^\n]*\n([\s\S]*?)(?:\n```|$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown))) {
    if (m.index > last) parts.push({ kind: "md", text: markdown.slice(last, m.index) });
    parts.push({ kind: "prompt", text: m[1] });
    last = re.lastIndex;
    if (m[0].length === 0) break;
  }
  if (last < markdown.length) parts.push({ kind: "md", text: markdown.slice(last) });
  return parts;
};

const CodeBlock = ({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) => {
  const [copied, setCopied] = useState(false);
  const codeElement = Children.toArray(children).find((child) => isValidElement(child));
  let codeText = "";
  let isPrompt = false;
  if (isValidElement<{ children?: ReactNode; className?: string }>(codeElement)) {
    isPrompt = /language-prompt/.test(codeElement.props.className ?? "");
    codeText = Children.toArray(codeElement.props.children)
      .map((child) => typeof child === "string" ? child : "")
      .join("");
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  if (isPrompt) return <PromptCard text={codeText} />;

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-border bg-muted/40">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="text-[10px] font-semibold text-muted-foreground">Code</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => void copyCode()} className="h-7 gap-1 px-2 text-[10px]">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre {...props} className="markdown-code max-w-full overflow-x-auto px-3 py-3 text-xs leading-relaxed">{children}</pre>
    </div>
  );
};

const SafeMarkdown = ({ children, className = "" }: { children: string; className?: string }) => (
  <div className={cn("ai-answer-markdown", className)}>
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex, rehypeHighlight]}
      components={{
        a: ({ href, children: linkChildren }) => {
          const safeHref = safeMarkdownUrl(href);
          if (!safeHref) return <span>{linkChildren}</span>;
          const external = /^https?:\/\//i.test(safeHref);
          return (
            <a href={safeHref} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="break-all text-primary underline underline-offset-2">
              {linkChildren}
            </a>
          );
        },
        img: () => null,
        pre: (props) => <CodeBlock {...props} />,
        table: ({ children: tableChildren }) => (
          <div className="my-3 max-w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">{tableChildren}</table>
          </div>
        ),
        th: ({ children: cellChildren }) => <th className="border border-border bg-muted px-2 py-1 text-left font-semibold">{cellChildren}</th>,
        td: ({ children: cellChildren }) => <td className="border border-border px-2 py-1 align-top">{cellChildren}</td>,
      }}
    >
      {normalizeMathMarkdown(children)}
    </ReactMarkdown>
  </div>
);

export default SafeMarkdown;