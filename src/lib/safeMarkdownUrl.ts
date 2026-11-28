export const safeMarkdownUrl = (href: string | undefined): string | null => {
  if (!href || href.startsWith("//")) return null;
  if (href.startsWith("/") || href.startsWith("#")) return href;
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
};