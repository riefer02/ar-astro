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
- Titles, dates, and claims come from `~/Code/job-hunt/profile/canonical-facts.md`. Never add a capability to `resume.md` or `llms.txt` that is not in the canonical facts.
- Adding a new hand-written work page means adding a `.md` mirror in `src/lib/agent-docs/` and an endpoint next to the page.
- Do not add `noindex`, paywalls, or bot-specific blocks. Every page is public on purpose so agent traffic stays real.
- The `Copy for AI` component (`src/components/CopyForAI.astro`) is the human-to-agent bridge. Point it at the page's `.md` twin.
