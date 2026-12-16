import type { ComponentProps, ReactNode } from "react";
import { MessageResponse } from "@/components/ai-elements/message";
import { cn } from "@/lib/utils";
import { safeMarkdownUrl } from "@/lib/safeMarkdownUrl";
import SafeMarkdown, { PromptCard, splitPromptBlocks } from "@/components/SafeMarkdown";
import { normalizeMathMarkdown } from "@/lib/mathMarkdown";

type MarkdownComponents = NonNullable<ComponentProps<typeof MessageResponse>["components"]>;

const safeComponents: MarkdownComponents = {
  a: ({ href, children }: { href?: string; children?: ReactNode }) => {
    const safeHref = safeMarkdownUrl(href);
    if (!safeHref) return <span>{children}</span>;
    const external = /^https?:\/\//i.test(safeHref);
    return (
      <a
        href={safeHref}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className="break-all text-primary underline underline-offset-2"
      >
        {children}
      </a>
    );
  },
  img: () => null,
};

type AIMessageRendererProps = Omit<ComponentProps<typeof MessageResponse>, "children"> & {
  children: string;
};

const AIMessageRenderer = ({ className, children, components, ...props }: AIMessageRendererProps) => {
  if (props.mode === "static") return <SafeMarkdown className={className}>{children}</SafeMarkdown>;
  const parts = splitPromptBlocks(normalizeMathMarkdown(children));
  if (parts.some((part) => part.kind === "prompt")) {
    return (
      <div className={cn("ai-answer-markdown", className)}>
        {parts.map((part, index) => part.kind === "prompt"
          ? <PromptCard key={index} text={part.text} />
          : <MessageResponse key={index} {...props} components={{ ...safeComponents, ...components }}>{part.text}</MessageResponse>)}
      </div>
    );
  }
  return <MessageResponse
    {...props}
    components={{ ...safeComponents, ...components }}
    className={cn("ai-answer-markdown", className)}
  >
    {normalizeMathMarkdown(children)}
  </MessageResponse>;
};

export default AIMessageRenderer;