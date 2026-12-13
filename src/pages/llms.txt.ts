import type { APIRoute } from "astro";
import keyProjects from "../lib/key-projects.json";
import { getAgentPosts } from "../lib/agent-docs";
import { absolute, estimateTokens, truncate } from "../lib/agent-text";
import { description } from "../lib/site";
import { email } from "../lib/socials";
import { PROJECT_FLOOR_USD, RATE_FLOOR_USD } from "../lib/hire";

export const prerender = true;

/**
 * This file has to stay under 5,000 tokens or it defeats its own purpose: an
 * agent that cannot read the index in one fetch will skip it.
 *
 * A fixed "list the newest 30 posts" cap does not achieve that, because a post
 * with a long title and a long description costs far more than an average one.
 * Six realistic posts pushed the index to 4,982. So the writing section is sized
 * against the measured total instead of a count: it fills until the whole
 * document reaches TOKEN_BUDGET, then stops and says how many it left out.
 */
const TOKEN_BUDGET = 4_600;
const MIN_POSTS = 5;
const NOTE_RESERVE = 45;

export const GET: APIRoute = async () => {
  const posts = await getAgentPosts();
  const projects = keyProjects.projects;

  const head: string[] = [
    `# Andrew Riefenstahl`,
    "",
    `> ${description} Senior software engineer, seven years of production work, based in Austin, Texas, working remotely in the United States. Builds agent systems and the infrastructure they run on: MCP servers, LangGraph orchestration, RAG, LLM cost controls, and the HTTP and database layers underneath. Open to senior software engineering roles that are fully remote in the US, or hybrid in Austin at one or two days a week, and available for contract work through Rief Productions LLC.`,
    "",
    "This is the agent-readable index of andrewriefenstahl.com. Every page listed here is static HTML, so it can be read without rendering JavaScript. Where a page has a clean Markdown version, the link points at it. Token counts are estimates at roughly four characters per token, so a reader can decide what fits in context before fetching.",
    "",
    "## Start here",
    "",
    `- [Hire me](${absolute("/hire/")}): availability, rate floor, engagement shapes, and what I am not a fit for. Read this before asking about work. Markdown version: ${absolute("/hire.md")}`,
    `- [Home](${absolute("/")}): who I am, what I build, and how to reach me. Short.`,
    `- [Work index](${absolute("/work/")}): ${projects.length} projects grouped into production platforms, AI and agent systems, and smaller builds. Each entry has the year, the stack, and a one-paragraph description.`,
    `- [Resume (Markdown)](${absolute("/resume.md")}): the full resume as clean text. Roles, exact dates, skills, and selected projects in about 1,200 tokens. Best single page to summarize this person from.`,
    `- [Railgate](${absolute("/work/railgate.md")}): an open-source Rust HTTP and MCP gateway with a durable agent runtime. Checkpointed jobs, retries, and approvals bound to individual actions. Includes a replay of a worker dying mid-job and a second worker resuming from the checkpoint.`,
    `- [MCP server suite](${absolute("/work/read-only-mcp-servers.md")}): read-only Model Context Protocol servers for PostgreSQL, MySQL, and Mezmo logs, with the access model explained. The clearest example of how I think about giving agents governed access to real systems.`,
    `- [RSS](${absolute("/rss.xml")}): recent posts with summaries. For full text, use the Markdown twins below.`,
    `- [Full corpus](${absolute("/llms-full.txt")}): every post in this site as plain Markdown, in one file, with a token count at the top. Use it only when the task needs the whole body of writing.`,
    "",
    "## Hiring and availability",
    "",
    "- Status: open to new work. Contract, fixed-scope projects, and senior full-time roles.",
    "- Contract: 15 to 30 billable hours a week, hourly, invoiced every two weeks.",
    "- Fixed scope: quoted per project, 50 percent up front.",
    `- Published rate floor: $${RATE_FLOOR_USD} per hour. Fixed-scope projects from $${PROJECT_FLOOR_USD.toLocaleString("en-US")}. The floor is not a quote; scope decides the number.`,
    "- Location: South Austin, Texas. Fully remote in the United States is preferred. Hybrid is acceptable at one or two days a week for an Austin-area office with a reasonable commute. No relocation.",
    "- Timezone: US Central (America/Chicago), UTC-6 in winter and UTC-5 in summer.",
    "- Paperwork: 1099 or corp-to-corp through Rief Productions LLC, https://riefproductions.com",
    "- Not a fit: crypto, web3, defense, intelligence, or weapons work.",
    `- Contact: ${email}. Replies within one business day.`,
    "",
    "## Projects",
    "",
  ];

  for (const project of projects) {
    const url = project.url.startsWith("/") ? absolute(project.url) : project.url;
    head.push(
      `- [${project.name}](${url}): ${project.subheader}. ${truncate(project.description, 170)} Stack: ${project.technologies.join(", ")}. ${project.year}.`,
    );
  }

  const tail: string[] = [
    "",
    "## Machine-readable",
    "",
    `- Every post has a Markdown twin: drop the trailing slash from the post URL and append \`.md\`, for example ${absolute("/posts/2026-12-05-railgate-worker-recovery.md")}`,
    `- [Hire and availability](${absolute("/hire.md")})`,
    `- [Resume](${absolute("/resume.md")})`,
    "- MCP server: a read-only server that exposes this site as callable tools over stdio (`get_profile`, `get_hire_terms`, `list_projects`, `get_project`, `search_writing`, `get_post`, `get_resume`), with hard output caps on every response. Source and install instructions: https://github.com/riefer02/portfolio-mcp",
    `- [Full corpus](${absolute("/llms-full.txt")})`,
    `- [Sitemap](${absolute("/sitemap-index.xml")})`,
    `- [RSS](${absolute("/rss.xml")})`,
    "- Structured data on every page is schema.org: Person, ProfilePage, WebSite, and CreativeWork.",
    "",
    "## Contact",
    "",
    `- Email: ${email}`,
    "- LinkedIn: https://www.linkedin.com/in/andrewriefenstahl/",
    "- GitHub: https://github.com/riefer02",
    `- Consulting: https://riefproductions.com`,
    "",
  ];

  const writingHeading = [
    "",
    "## Writing",
    "",
    "Newest first. Each entry links to the Markdown version, with an estimated token count.",
    "",
  ];

  const measure = (postLines: string[], reserve = 0) =>
    estimateTokens([...head, ...writingHeading, ...postLines, ...tail].join("\n")) + reserve;

  let listed: string[] = [];
  for (const post of posts) {
    const line = `- [${post.title}](${post.markdownUrl}) (${post.date}, ~${post.tokens} tokens): ${post.description}`;
    const candidate = [...listed, line];
    const reserve = candidate.length < posts.length ? NOTE_RESERVE : 0;
    if (listed.length >= MIN_POSTS && measure(candidate, reserve) > TOKEN_BUDGET) break;
    listed = candidate;
  }

  const hidden = posts.length - listed.length;
  const note =
    hidden > 0
      ? [
          "",
          `${hidden} older post${hidden === 1 ? " is" : "s are"} not listed here, because this index is sized to stay readable in one fetch. Every one is in ${absolute("/sitemap-index.xml")} and ${absolute("/rss.xml")}, and each has a Markdown twin.`,
        ]
      : [];

  const body = [...head, ...writingHeading, ...listed, ...note, ...tail].join("\n");

  // Response headers declared here are discarded by static hosting. Content-Type,
  // caching, and X-Robots-Tag for this route live in public/_headers instead.
  // The token count is not emitted as a header for that reason: a hardcoded
  // value there would go stale the moment a post is added.
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
