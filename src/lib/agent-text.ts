import { siteUrl } from "./site";

/**
 * Pure text helpers for the agent-readable surface: `/llms.txt`,
 * `/llms-full.txt`, and every `.md` mirror.
 *
 * Nothing here touches Astro or the content collections, so all of it can be
 * unit tested without a build. Anything that reads a collection belongs in
 * `agent-docs.ts` instead.
 */

/** Rough token estimate: ~4 characters per token after collapsing whitespace. */
export const estimateTokens = (text: string) =>
  Math.ceil(text.replace(/\s+/g, " ").trim().length / 4);

export const absolute = (path: string) => new URL(path, siteUrl).href;

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const SITE_ORIGIN = siteUrl.replace(/\/$/, "");

/**
 * Root-relative links only resolve on the site itself. A saved copy of a
 * Markdown document needs absolute URLs, so every `.md` surface routes its
 * body through this one rule.
 *
 * Only Markdown link and image targets are rewritten (`](` / `![`). Raw HTML
 * `<a href="/x">` and link text that merely mentions a path are left alone.
 * Example links inside fenced code blocks are rewritten too, which is a known
 * limitation: no post currently contains one.
 */
export const absolutiseLinks = (markdown: string) =>
  markdown.replace(/\]\(\//g, `](${SITE_ORIGIN}/`);

/** Every Markdown endpoint responds the same way; Netlify sets the cache policy. */
export const markdownResponse = (body: string) =>
  new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });

/** Markdown document shape used by every `.md` mirror on the site. */
export function markdownDocument({
  title,
  description,
  url,
  published,
  updated,
  body,
}: {
  title: string;
  description?: string;
  url: string;
  published?: string;
  updated?: string;
  body: string;
}) {
  const lines = [
    `# ${title}`,
    "",
    `Source: ${url}`,
    ...(description ? ["", `Summary: ${description}`] : []),
    ...(published ? [`Published: ${published}`] : []),
    ...(updated ? [`Updated: ${updated}`] : []),
    "",
    "---",
    "",
    absolutiseLinks(body).trim(),
    "",
  ];
  return lines.join("\n");
}

const ELLIPSIS = "...";

/**
 * Trim prose for an index entry without cutting mid-word. The returned string
 * is never longer than `max`, ellipsis included.
 *
 * Below four characters there is no room for an ellipsis, so the text is cut
 * flat rather than returning something longer than the caller asked for.
 */
export function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  if (max <= ELLIPSIS.length) return text.slice(0, Math.max(max, 0));

  const cut = text.slice(0, max - ELLIPSIS.length);
  const nextChar = text[cut.length] ?? "";
  const endsAtWord = cut === "" || /\s$/.test(cut) || /\s/.test(nextChar);
  const stem = endsAtWord ? cut.trimEnd() : cut.replace(/\S+$/, "").trimEnd();

  if (stem === "") {
    // No word boundary inside the budget: cut flat for whitespace, or keep the
    // token and ellipsis so the reader can still tell the text was trimmed.
    return /^\s*$/.test(cut) ? text.slice(0, max) : `${cut}${ELLIPSIS}`;
  }

  return `${stem.replace(/[,;:.]$/, "")}${ELLIPSIS}`;
}
