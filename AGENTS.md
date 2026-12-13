# AGENTS.md

Local agent guidance for this repository.

## Blog Drafting

When drafting blog posts from user-provided notes, dictation, transcripts, or "stream of thought" content:

- Preserve the author's grammar, syntax, pronouns, cadence, and rough structure by default.
- Prefer light cleanup for readability over heavy rewriting.
- Do not turn spoken notes into a more polished essay unless the user explicitly asks for that.
- Preserve first-person voice and informal transitions when they are part of the author's style.

## Blog Publishing Workflow

- Posts live in `src/content/posts/*.md`.
- Required frontmatter is validated in `src/content/config.ts`.
- Post images live in `src/assets/images/`.
- Use `pnpm generate:blog-image -- <path-to-post.md>` as the default workflow for blog art generation.
- The blog image generator builds its prompt from post metadata and body context, follows the site's forest palette, and subtly hides a Shih Tzu as an easter egg when appropriate.
- Use `--scene "<description>"` to inject specific scene direction into the prompt (e.g., `pnpm generate:blog-image -- <path-to-post.md> --scene "A floating Buddha statue hidden in a fading sunset overlooking a man navigating a labyrinth of cardboard boxes."`).
- Use `--prompt-only` to inspect the generated prompt without calling the API.
- `pnpm generate:og -- <path-to-post.md>` is a legacy/local OG card tool and should not be the default choice for new blog art.
- Run `pnpm build` to verify routes, content schema, and Pagefind indexing.

## Agent-Readable Surface (AEO)

This site is optimized for AI agents and coding assistants as well as people. Keep the machine layer accurate.

| Route | Source | Notes |
|---|---|---|
| `/llms.txt` | `src/pages/llms.txt.ts` | Generated. Agent index: summary, start-here links, all projects, all posts with Markdown links and token counts. Must stay under 5,000 tokens. |
| `/llms-full.txt` | `src/pages/llms-full.txt.ts` | Generated. Profile plus every post body in one file. |
| `/resume.md` | `src/lib/agent-docs/resume.md` | Hand-maintained. The canonical machine-readable resume. Keep it in sync with any resume change. |
| `/hire/` | `src/pages/hire/index.astro` | The availability and rate page. Commercial terms live in `src/lib/hire.ts`. |
| `/hire.md` | `src/lib/agent-docs/hire.md` | Hand-maintained mirror of the hire page. Rate and location must match `src/lib/hire.ts`. |
| `/work/railgate.md` | `src/lib/agent-docs/railgate.md` | Hand-maintained mirror of the work page prose. |
| `/work/read-only-mcp-servers.md` | `src/lib/agent-docs/read-only-mcp-servers.md` | Hand-maintained mirror. |
| `/posts/<slug>.md` | `src/pages/posts/[...slug].md.ts` | Generated from the post source. Root-relative links are rewritten to absolute. |

Rules:

- `pnpm check:aeo` builds and verifies the layer: robots policy, index budget, Markdown twins, working links, and page weight. Run it before shipping a post.
- `pnpm verify` is the full gate: unit tests, `astro check` for types, then `check:aeo`. This is what Netlify runs.
- Titles, dates, and claims come from `~/Code/job-hunt/profile/canonical-facts.md`. Never add a capability to `resume.md` or `llms.txt` that is not in the canonical facts.
- Adding a new hand-written work page means adding a `.md` mirror in `src/lib/agent-docs/` and an endpoint next to the page.
- Do not add `noindex`, paywalls, or bot-specific blocks. Every page is public on purpose so agent traffic stays real.
- The `Copy for AI` component (`src/components/CopyForAI.astro`) is the human-to-agent bridge. Point it at the page's `.md` twin.

## Publishing a post (no surprises)

`pnpm build` fails loudly if any of this is wrong, which is the point. Nothing
here is silent.

1. **Add `src/content/posts/<date>-<slug>.md`.** Required frontmatter, all
   validated by `src/content/config.ts`: `title`, `pubDate`, `description`,
   `author`, `image.url`, `image.alt`, `tags`. A missing `tags` array fails the
   build rather than quietly dropping the post from search.
2. **Run `pnpm verify`.** Tests plus the agent-readiness check; this is what
   Netlify runs, so if it passes locally the deploy will pass.
3. **You do not need to touch `llms.txt`.** It sizes itself: it adds posts until
   the whole document reaches ~4,600 tokens, then stops and reports how many it
   left out. A long title and description cannot blow the budget. Everything not
   listed is still in the sitemap, the RSS feed, and its own `.md` twin.
4. **Every post gets a `/posts/<slug>.md` twin automatically.** No action needed.

### The two hand-maintained mirrors

`src/lib/agent-docs/resume.md` and `hire.md` are written by hand, not generated.
That is deliberate, and it is also the only place drift can start.

- **Changing the rate or project floor:** edit `RATE_FLOOR_USD` /
  `PROJECT_FLOOR_USD` in `src/lib/hire.ts`. The page and the schema follow
  automatically. Then update `hire.md` and `resume.md` by hand. `check:aeo`
  **fails the build** if either file still quotes the old number, so a mismatch
  cannot reach production.
- **Changing the wording of the terms** (engagement shapes, location policy) is
  not machine-checked. If you edit `/hire/`, edit `hire.md` in the same commit.
  The check guards numbers, not prose.

### The MCP server lags by design

`~/Code/portfolio-mcp` carries a committed snapshot of this site at
`data/portfolio.json`. New posts and edited documents do **not** appear in the
MCP server until you rebuild it:

```bash
cd ~/Code/portfolio-mcp && npm run build:data && npm run smoke && git push
```

The site is never wrong about itself; only the MCP snapshot goes stale. If a
post must appear in the MCP server, do this step.

### Growth ceilings worth knowing

| File | Grows with | Soft limit | What happens |
|---|---|---|---|
| `llms.txt` | posts, until the budget fills | 5,000 tokens | self-caps at ~4,600; never grows again |
| `llms-full.txt` | every post, forever | 90,000 (warn), 120,000 (warn louder) | still serves; agents just have to chunk it |
| `resume.md` | your edits | 2,500 (warn) | hand-maintained |

At roughly 1,700 tokens per post, `llms-full.txt` reaches its first warning
around 25 more posts. That is not a failure, just the point where the single
file stops being a reasonable one-shot read.
