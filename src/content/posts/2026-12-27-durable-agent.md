---
title: "Durable Agent: A Persistent Assistant for the Whole Organization"
pubDate: 2026-12-27
description: "A persistent, tenant-isolated assistant for an entire organization: workflows, model routing, memory, approvals, channels, and security."
author: "Andrew Riefenstahl"
image:
  url: "@/assets/images/durable-agent-header.jpg"
  alt: "Editorial illustration of a glowing assistant hub in a forest clearing connected to documents, a calendar, chat bubbles, an approval shield, and a small organization building, surrounded by separate glass-walled user rooms and a sleeping Shih Tzu in the foreground."
  quality: 80
tags:
  [
    "AI",
    "agents",
    "durable agent",
    "enterprise",
    "security",
    "Cloudflare",
    "T3 Code",
  ]
---

I'm building [Durable Agent](https://agent.terlinguacowboy.com/): a production persistent assistant for an entire organization. Same category as Microsoft Copilot, Google Gemini Enterprise, Atlassian Rovo, or Glean — but built end to end as a real product I own and operate, not a wrapper or a demo. Each person gets their own assistant, threads, files, and memory; the org gets shared knowledge, projects, approvals, workflows, and tenant isolation with no cross-user leaks.

It's closed source, invite-only behind Cloudflare Access, and running on Cloudflare Workers, Durable Objects, and Workers AI.

![Durable Agent chat showing a scheduled Google Ads performance briefing for Casa Patron Alto.](../../assets/images/durable-agent-chat.png)

*Daily briefing: conversions and campaign health for my parents' rental property, [Casa Patron Alto](https://casapatronalto.com).*

## What it does

The first real workload is [Casa Patron Alto](https://casapatronalto.com), my parents' rental property. It reads the Google Ads account, checks conversion tracking, and sends scheduled daily or weekly updates. The loop is the product: read, summarize, propose, wait for approval, verify.

![The Tools directory, grouped by Workspace, Team workflows, Automation, and Account.](../../assets/images/durable-agent-tools.png)

*Tools grouped by task, not layer.*

- **Persistent storage:** one Durable Object per user with durable SQLite workspace, history, and files surviving restarts and hibernation.
- **Threads and branching:** named conversations, pins, archives, search, branches carrying context from a chosen message.
- **Memory:** typed notes with review, expiry, confidence, and use receipts; suggestions need explicit acceptance, shared memory only after owner approval.
- **Documents and knowledge:** personal and shared libraries, PDF/DOCX extraction, ACL-checked unified search.
- **Projects and shared work:** membership, instructions, tasks, files, tool permissions, shared-memory collections.
- **Automation:** schedules, versioned event workflows (email, doc change, overdue task, unanswered run, ad threshold), goals with caps and stop rules, report templates, findings.
- **Model routing (experimental):** a typed Workers AI router (`@cf/cloudflare/clef-2`) reads only the current prompt and scores a bounded intent, single-task flag, and write probability. Deterministic policy fast-paths safe read-only requests (memory recall, knowledge search, workspace and schedule listings) in ~200 ms, while writes, ambiguity, timeouts, and errors fall back to the durable agent loop. Evaluated at 74/80 (92.5%) intent accuracy with zero unsafe fast paths and about $0.17 per 1,000 routing calls.
- **Approvals:** durable single-use approvals for external writes; elevated actions browser-only, revalidated on resume, never auto-retried.
- **Channels:** web chat, Slack DMs and allowlisted mentions, verified two-way email, SMS, live voice, phone hotline.
- **Tools and artifacts:** Google Ads, Google Drive, MCP servers with per-tool risk classes, approval-gated Browser Run reads, bounded QuickJS sandbox, PDF/XLSX/PPTX/CSV/JSON/chart artifacts.
- **Data controls:** bounded personal and org exports, retention/reset/purge, link revocation, owner offboarding.

![Scheduled runs panel with a weekly Google Ads review for Casa Patron Alto.](../../assets/images/durable-agent-scheduled.png)

*Scheduled runs deliver to chat, Slack, or verified email.*

## Security is the feature

- **Authenticate before routing.** Cloudflare Access verifies the caller; the Worker hashes identity into the object name. The URL never selects the user or tenant.
- **Tenant isolation by construction.** One Durable Object per user plus per-org vaults for projects, shared memory, connections, call state, and channels, with org scope on every request.
- **Explicit scopes.** Personal data needs a matching subject grant; org and collection data need an org grant. Client identity headers are stripped and overwritten.
- **Fail-closed sharing.** Shared docs, memory, and Slack mentions use separate audience contexts with allowlists, expiry, and revalidation before every run and delivery.
- **Secrets stay out of prompts.** Provider tokens are AES-256-GCM encrypted with AAD bound to org, owner, and provider; short-lived tokens go only to the invoking tool.
- **Approval-gated actions.** Writes park behind durable approvals; budget changes are elevated and browser-only; approval rechecks membership, allowlist, caps, and goal state before executing once.
- **Content-free operations.** Logs, metrics, and feedback hold no prompts, replies, tool arguments, URLs, or document titles. Leases are capped, sessions revocable, budgets per user.
- **Offboarding and export.** Revoking a link or offboarding someone cancels pending deliveries, scrubs org references, and schedules assistant purge.

![Owner admin panel showing runtime configuration and integration status.](../../assets/images/durable-agent-admin.png)

*Owner-only Admin shows configuration, integration health, and content-free pilot evidence.*

## Why I'm building it

I wanted a real product proving AI product engineering end to end: tenant isolation, durable state, approvals, channels, deployment, and operations. Durable Agent already does useful work on Google Ads and the rental property, and the architecture is ready for more workflows and orgs.

The interface uses a small design-system layer inspired by [T3 Code's open-source web UI](https://github.com/pingdotgg/t3code) — semantic theme tokens, shared control classes, and dialog/button variants separate from layout. I've been enjoying T3 Code lately, and it shows.

Closed source — see it at [agent.terlinguacowboy.com](https://agent.terlinguacowboy.com/). And yes — Dayzee the Shih Tzu is still my best friend. <3
