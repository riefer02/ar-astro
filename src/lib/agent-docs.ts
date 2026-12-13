import type { CollectionEntry } from "astro:content";
import { getSortedPosts } from "./content";
import { absolute, estimateTokens, isoDate } from "./agent-text";

/** Collection access for the agent-readable surface. Text helpers live in `agent-text.ts`. */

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
