import type { CollectionEntry } from "astro:content";
import { getSortedPosts } from "./content";
import { siteUrl } from "./site";

/** Rough token estimate: ~4 characters per token after collapsing whitespace. */
export const estimateTokens = (text: string) =>
  Math.ceil(text.replace(/\s+/g, " ").trim().length / 4);

export const absolute = (path: string) => new URL(path, siteUrl).href;

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export type PostLike = CollectionEntry<"posts">;

export interface AgentPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  url: string;
  markdownUrl: string;
  tokens: number;
  tags: string[];
}

export async function getAgentPosts(): Promise<AgentPost[]> {
  const posts = await getSortedPosts();
  return posts.map((entry) => ({
    slug: entry.id,
    title: entry.data.title,
    description: entry.data.description,
    date: isoDate(entry.data.pubDate),
    url: absolute(`/posts/${entry.id}/`),
    markdownUrl: absolute(`/posts/${entry.id}.md`),
    tokens: estimateTokens(entry.body ?? ""),
    tags: entry.data.tags,
  }));
}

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
  // Root-relative links in the source Markdown only resolve on the site itself.
  // An agent that saved this file needs absolute URLs.
  const absoluteBody = body.replace(/\]\(\//g, `](${siteUrl.replace(/\/$/, "")}/`);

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
    absoluteBody.trim(),
    "",
  ];
  return lines.join("\n");
}

/** Trim prose for an index entry without cutting mid-word. */
export function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : max).replace(/[,;:.]$/, "")}...`;
}
