import type { APIRoute } from "astro";
import { getSortedPosts } from "../lib/content";
import { absolute, estimateTokens, isoDate } from "../lib/agent-docs";
import { description, siteUrl } from "../lib/site";
import { email } from "../lib/socials";

const SITE = siteUrl.replace(/\/$/, "");

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();

  const source = [
    "# Andrew Riefenstahl, full corpus",
    "",
    `Source: ${absolute("/llms-full.txt")}`,
    `Index: ${absolute("/llms.txt")}`,
    "",
    `> ${description}`,
    "",
    "This file is every post on andrewriefenstahl.com as plain Markdown, plus a short profile.",
    "It is one document, meant to be read whole when a task needs the full body of writing.",
    "For a normal lookup, prefer /llms.txt and the individual .md pages it links.",
    "",
    "## Profile",
    "",
    "Senior software engineer, seven years of production work, Austin, Texas, remote in the US.",
    "Full-stack, platform, and infrastructure. Ships agent systems and the systems they run on:",
    "MCP servers, LangGraph orchestration, RAG, LLM cost controls, and the HTTP and database layers underneath.",
    "Independent consultant through Rief Productions LLC since 2020. Senior Software Engineer at",
    "Fetch.ai / Flockx from May 2022 to June 2026.",
    "",
    `Contact: ${email} · https://github.com/riefer02 · https://www.linkedin.com/in/andrewriefenstahl/ · https://riefproductions.com`,
    "",
  ];

  // Same rewrite the single-post twins use: a saved copy of this file has to
  // work outside the site, so root-relative links become absolute URLs.
  const absolutise = (markdown: string) =>
    markdown.replace(/\]\(\//g, `](${SITE}/`);

  const documents = posts.map((post) => {
    const url = absolute(`/posts/${post.id}/`);
    return [
      "",
      "---",
      "",
      `# ${post.data.title}`,
      "",
      `URL: ${url}`,
      `Markdown: ${absolute(`/posts/${post.id}.md`)}`,
      `Published: ${isoDate(post.data.pubDate)}`,
      `Tags: ${post.data.tags.join(", ")}`,
      "",
      post.data.description,
      "",
      absolutise((post.body ?? "").trim()),
      "",
    ].join("\n");
  });

  const body = [...source, ...documents].join("\n");
  const tokens = estimateTokens(body);

  // The count goes in the body, not a header: static hosting drops the headers
  // this endpoint declares, and a hardcoded one would go stale.
  const header = `<!-- token estimate: ${tokens} -->\n`;

  return new Response(header + body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
