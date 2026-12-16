/** Convert common LaTeX delimiters to the dollar form used by both Markdown renderers. */
export function normalizeMathMarkdown(markdown: string): string {
  return markdown.split(/(```[\s\S]*?```)/g).map((part, index) => {
    if (index % 2 === 1) return part;
    return part
      .replace(/\\\[([\s\S]*?)\\\]/g, (_match, equation: string) => `\n\n$$${equation.trim()}$$\n\n`)
      .replace(/\\\(([\s\S]*?)\\\)/g, (_match, equation: string) => `$${equation.trim()}$`);
  }).join("");
}
