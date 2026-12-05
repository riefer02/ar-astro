import type { APIRoute } from "astro";
import keyProjects from "../lib/key-projects.json";
import { absolute, estimateTokens, getAgentPosts, truncate } from "../lib/agent-docs";
import { description } from "../lib/site";
import { email } from "../lib/socials";

export const prerender = true;

const intro = `# Andrew Riefenstahl

> ${description} Senior software engineer, seven years of production work, based in Austin, Texas, working remotely in the United States. Builds agent systems and the infrastructure they run on: MCP servers, LangGraph orchestration, RAG, LLM cost controls, and the HTTP and database layers underneath. Open to senior software engineering roles that are fully remote in the US, or hybrid in Austin at one or two days a week, and available for contract work through Rief Productions LLC.

This is the agent-readable index of andrewriefenstahl.com. Every page listed here is static HTML, so it can be read without rendering JavaScript. Where a page has a clean Markdown version, the link points at it. Token counts are estimates at roughly four characters per token, so a reader can decide what fits in context before fetching.`;

export const GET: APIRoute = async () => {
  const posts = await getAgentPosts();
  const projects = keyProjects.projects;

  const lines: string[] = [intro];

  lines.push(
    "",
    "## Start here",
    "",
    `- [Hire me](${absolute("/hire/")}): availability, rate floor, engagement shapes, and what I am not a fit for. Read this before asking about work. Markdown version: ${absolute("/hire.md")}`,
    `- [Home](${absolute("/")}): who I am, what I build, and how to reach me. Short.`,
    `- [Work index](${absolute("/work/")}): fourteen projects grouped into production platforms, AI and agent systems, and smaller builds. Each entry has the year, the stack, and a one-paragraph description.`,
    `- [Resume (Markdown)](${absolute("/resume.md")}): the full resume as clean text. Roles, exact dates, skills, and selected projects in about 1,200 tokens. Best single page to summarize this person from.`,
    `- [Railgate](${absolute("/work/railgate.md")}): an open-source Rust HTTP and MCP gateway with a durable agent runtime. Checkpointed jobs, retries, and approvals bound to individual actions. Includes a replay of a worker dying mid-job and a second worker resuming from the checkpoint.`,
    `- [MCP server suite](${absolute("/work/read-only-mcp-servers.md")}): read-only Model Context Protocol servers for PostgreSQL, MySQL, and Mezmo logs, with the access model explained. The clearest example of how I think about giving agents governed access to real systems.`,
    `- [RSS](${absolute("/rss.xml")}): recent posts with summaries. For full text, use the Markdown twins below.`,
    `- [Full corpus](${absolute("/llms-full.txt")}): every post in this site as plain Markdown, in one file, with a token count at the top. Use it only when the task needs the whole body of writing.`,
  );

  lines.push(
    "",
    "## Hiring and availability",
    "",
    "- Status: open to new work. Contract, fixed-scope projects, and senior full-time roles.",
    "- Contract: 15 to 30 billable hours a week, hourly, invoiced every two weeks.",
    "- Fixed scope: quoted per project, 50 percent up front.",
    "- Published rate floor: $110 per hour. Fixed-scope projects from $5,000. The floor is not a quote; scope decides the number.",
    "- Location: South Austin, Texas. Fully remote in the United States is preferred. Hybrid is acceptable at one or two days a week for an Austin-area office with a reasonable commute. No relocation.",
    "- Timezone: US Central (America/Chicago), UTC-6 in winter and UTC-5 in summer.",
    "- Paperwork: 1099 or corp-to-corp through Rief Productions LLC, https://riefproductions.com",
    "- Not a fit: crypto, web3, defense, intelligence, or weapons work.",
    "- Contact: andrew.riefenstahl@gmail.com. Replies within one business day.",
  );

  lines.push("", "## Projects", "");
  for (const project of projects) {
    const url = project.url.startsWith("/") ? absolute(project.url) : project.url;
    lines.push(
      `- [${project.name}](${url}): ${project.subheader}. ${truncate(project.description, 170)} Stack: ${project.technologies.join(", ")}. ${project.year}.`,
    );
  }

  lines.push("", "## Writing", "");
  lines.push(
    "Newest first. Each entry links to the Markdown version, with an estimated token count.",
    "",
  );
  const WRITING_LIMIT = 30;
  const listed = posts.slice(0, WRITING_LIMIT);
  for (const post of listed) {
    lines.push(
      `- [${post.title}](${post.markdownUrl}) (${post.date}, ~${post.tokens} tokens): ${post.description}`,
    );
  }
  if (posts.length > listed.length) {
    lines.push(
      "",
      `${posts.length - listed.length} older posts are not listed here to keep this index inside its token budget. They are all in ${absolute("/sitemap-index.xml")} and ${absolute("/rss.xml")}, and every post has a Markdown twin.`,
    );
  }

  lines.push(
    "",
    "## Machine-readable",
    "",
    `- Every post has a Markdown twin: drop the trailing slash from the post URL and append \`.md\`, for example ${absolute("/posts/2026-12-05-railgate-worker-recovery.md")}`,
    `- [Hire and availability](${absolute("/hire.md")})`,
    `- [Resume](${absolute("/resume.md")})`,
    "- MCP server: `@riefer02/portfolio-mcp` exposes this site as callable read-only tools over stdio (`get_profile`, `get_hire_terms`, `list_projects`, `get_project`, `search_writing`, `get_post`, `get_resume`), with hard output caps. Install with `npx -y @riefer02/portfolio-mcp`. Source: https://github.com/riefer02/portfolio-mcp",
    `- [Full corpus](${absolute("/llms-full.txt")})`,
    `- [Sitemap](${absolute("/sitemap-index.xml")})`,
    `- [RSS](${absolute("/rss.xml")})`,
    `- Structured data on every page is schema.org: Person, ProfilePage, WebSite, and CreativeWork.`,
    "",
    "## Contact",
    "",
    `- Email: ${email}`,
    "- LinkedIn: https://www.linkedin.com/in/andrewriefenstahl/",
    "- GitHub: https://github.com/riefer02",
    `- Consulting: https://riefproductions.com`,
    "",
  );

  const body = lines.join("\n");
  const tokens = estimateTokens(body);

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Token-Estimate": String(tokens),
      "X-Robots-Tag": "all",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
