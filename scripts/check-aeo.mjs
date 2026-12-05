#!/usr/bin/env node
// Agent-readiness check for andrewriefenstahl.com.
// Run after `astro build`: node scripts/check-aeo.mjs
//
// Verifies the machine-readable layer that agents depend on:
//   - robots.txt exists, does not block anyone, and points at the sitemap
//   - llms.txt and llms-full.txt exist and stay inside a sane token budget
//   - every post HTML page has a Markdown twin
//   - every same-origin link in llms.txt resolves to a real file in dist
//   - no single HTML page is so heavy an agent would truncate it

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const SITE = "https://andrewriefenstahl.com";

const failures = [];
const warnings = [];
const stats = [];

const tokenEstimate = (text) =>
  Math.ceil(text.replace(/\s+/g, " ").trim().length / 4);

const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);

const readDist = (path) => {
  const file = join(dist, path);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
};

// --- robots.txt -----------------------------------------------------------
const robots = readDist("robots.txt");
if (!robots) {
  fail("robots.txt is missing from dist");
} else {
  // The policy for this site is "allow everything". Any non-empty Disallow is a
  // failure, including the catch-all `User-agent: *` group, which the first
  // version of this check silently skipped.
  const disallows = [...robots.matchAll(/^\s*Disallow:\s*(\S+)\s*$/gim)].map((match) => match[1]);
  if (disallows.length) fail(`robots.txt disallows ${disallows.join(", ")}`);
  if (!/Sitemap:\s*https?:\/\//i.test(robots)) fail("robots.txt has no Sitemap line");
  if (!/llms\.txt/i.test(robots)) warn("robots.txt does not mention llms.txt");
}

// --- llms.txt -------------------------------------------------------------
const index = readDist("llms.txt");
if (!index) {
  fail("llms.txt is missing from dist");
} else {
  const tokens = tokenEstimate(index);
  stats.push(["llms.txt", tokens, "tokens", tokens > 5000 ? "over the 5k index budget" : "ok"]);
  if (tokens > 5000) fail(`llms.txt is ${tokens} tokens, over the 5000 token index budget`);
  if (!/^# /m.test(index)) fail("llms.txt has no H1");
  if (!/^> /m.test(index)) fail("llms.txt has no one-line summary block");

  const links = [...index.matchAll(/\]\((https:\/\/andrewriefenstahl\.com[^)\s]+)\)/g)].map(
    (m) => m[1],
  );
  const seen = new Set();
  for (const link of links) {
    // A bare `https://andrewriefenstahl.com/` link used to be skipped entirely.
    const path = link.replace(SITE, "").replace(/^\//, "").split("#")[0] || "index.html";
    if (seen.has(path)) continue;
    seen.add(path);
    const candidates = [path, join(path, "index.html")];
    if (!candidates.some((c) => existsSync(join(dist, c)))) {
      fail(`llms.txt links to ${link} but nothing is built at dist/${path}`);
    }
  }
}

// --- llms-full.txt --------------------------------------------------------
const full = readDist("llms-full.txt");
if (!full) {
  fail("llms-full.txt is missing from dist");
} else {
  const tokens = tokenEstimate(full);
  stats.push(["llms-full.txt", tokens, "tokens", tokens > 120000 ? "large for a single context" : "ok"]);
  if (tokens > 120000) warn(`llms-full.txt is ${tokens} tokens; most agents will need to chunk it`);
}

// --- Markdown twins for posts --------------------------------------------
const readdirSafe = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

// One directory level only: /posts/<slug>/. Pagination lives at /posts/2/ etc.
const postPages = readdirSafe(join(dist, "posts"))
  .filter((entry) => entry.isDirectory() && !/^\d+$/.test(entry.name))
  .map((entry) => entry.name);

if (!postPages.length) fail("no post pages found under dist/posts");

for (const slug of postPages) {
  const md = join(dist, "posts", `${slug}.md`);
  if (!existsSync(md)) fail(`post /posts/${slug}/ has no Markdown twin at /posts/${slug}.md`);
}

// --- resume.md / hire.md --------------------------------------------------
const resume = readDist("resume.md");
if (!resume) {
  fail("resume.md is missing from dist");
} else {
  const tokens = tokenEstimate(resume);
  stats.push(["resume.md", tokens, "tokens", tokens > 2500 ? "long for a resume" : "ok"]);
  if (tokens > 2500) warn(`resume.md is ${tokens} tokens; consider trimming`);
}

const hire = readDist("hire.md");
if (!hire) {
  fail("hire.md is missing from dist");
} else {
  stats.push(["hire.md", tokenEstimate(hire), "tokens", "ok"]);
  if (!/\$\d{2,3} per hour/.test(hire)) fail("hire.md does not state an hourly rate");
  if (!/South Austin/.test(hire)) fail("hire.md does not state a location");
}

if (!existsSync(join(dist, "hire", "index.html"))) fail("/hire/ page is missing from dist");

// --- HTML weight ----------------------------------------------------------
const heavy = [];
const walkHtml = (dir) => {
  for (const entry of readdirSafe(dir)) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "pagefind" || entry.name === "_astro") continue;
      walkHtml(full);
    } else if (entry.name.endsWith(".html")) {
      const html = readFileSync(full, "utf8");
      const tokens = tokenEstimate(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " "));
      if (tokens > 30000) heavy.push(`${full.replace(dist, "")} (${tokens} tokens)`);
    }
  }
};
walkHtml(dist);

for (const page of heavy) fail(`page too large for a single agent read: ${page}`);

// --- report ---------------------------------------------------------------
const width = Math.max(...stats.map((s) => s[0].length), 10);
for (const [name, tokens, unit, note] of stats) {
  console.log(`${name.padEnd(width)}  ${String(tokens).padStart(7)} ${unit}  ${note}`);
}

if (warnings.length) {
  console.log("\nWarnings:");
  for (const message of warnings) console.log(`  ! ${message}`);
}

if (failures.length) {
  console.log("\nFailures:");
  for (const message of failures) console.log(`  x ${message}`);
  process.exit(1);
}

console.log("\nAgent-readiness check passed.");
