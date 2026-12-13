import type { APIRoute } from "astro";
import body from "../lib/agent-docs/hire.md?raw";
import { markdownResponse } from "../lib/agent-text";

export const prerender = true;

export const GET: APIRoute = () => markdownResponse(body);
