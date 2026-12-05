import type { APIRoute } from "astro";
import body from "../../lib/agent-docs/read-only-mcp-servers.md?raw";

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
