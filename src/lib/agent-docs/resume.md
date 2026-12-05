# Andrew Riefenstahl

Senior Software Engineer. Full-Stack, Platform, and Infrastructure. US Remote.

Austin, TX · andrew.riefenstahl@gmail.com · (817) 897-4599
https://andrewriefenstahl.com · https://github.com/riefer02 · https://www.linkedin.com/in/andrewriefenstahl/

Available for contract work from $110 per hour, and for senior roles that are
fully remote in the United States. Details: https://andrewriefenstahl.com/hire.md

## Summary

Senior full-stack engineer with 7+ years building and operating production
systems, from React front ends to Python and TypeScript services and the cloud
infrastructure underneath them. At Fetch.ai / Flockx, owned a multi-tenant
platform for two client teams, its generated SDKs, and the agent systems on top.
Cares about clear service boundaries, safe deploys, and systems that fail
visibly and recover cleanly.

## Experience

### Fetch.ai / Flockx · Senior Software Engineer
May 2022 to Jun 2026

- Designed, built, and scaled a multi-tenant backend for two client teams with
  FastAPI, Django ORM, PostgreSQL, Celery, a Redis Streams event bus and
  append-only log, Elasticsearch, and parent/child span tracing.
- Standardized web and mobile clients on one contract through a Turborepo
  monorepo and auto-generated TypeScript SDKs, so every client consumed shared
  backend services the same way.
- Architected and owned production LangGraph agent orchestration with RAG,
  WebSocket chat, MCP-connected tools, and persistent memory for natural-language
  queries across tenants.
- Built AI-assisted review pipelines in CI/CD, set review, testing, and
  documentation standards, and mentored engineers across the team.
- Operated production systems on AWS with Sentry monitoring and incident
  follow-up; shipped Stripe, Mapbox, and Intercom integrations.

### Rief Productions LLC · Independent Software Consultant
Jan 2020 to Present

- Manage three production hosts (AWS EC2, Lightsail, cPanel) plus Azure App
  Service and a GCP deployment. Operate Linux and Docker, provision with
  high-level Terraform, build CI/CD pipelines, ship on a feature cadence, and
  handle SSH, daily backups and snapshots, diagnostics, patching, and cleanup.
- Own A Bowl of Red end to end on a single AWS EC2 server: Astro and Strapi,
  Stripe ticketing, deployments, daily backups, monitoring, and production
  maintenance supporting roughly $140K in annual ticket sales. Scale compute up
  during incidents and back down to control cost.

### White Lion Interactive · Full-Stack Developer
Feb 2021 to Jul 2022

- Built enterprise React apps and custom WordPress and PHP backends with SQL,
  third-party API integrations, and CircleCI deployment pipelines.

### IDEA Public Schools · Computer Science Educator
Aug 2020 to Feb 2021

- Taught computer science.

### Hello World · Web Developer / Curriculum Writer
Aug 2019 to May 2020

- Built a React and Redux LMS and wrote curriculum alongside it.

## Selected projects

- **MCP Server Suite**, since 2025. Authored safety-first Model Context Protocol
  servers that give AI assistants governed, read-only access to PostgreSQL,
  MySQL, and logs, with structured logging and quota-conscious queries.
  https://andrewriefenstahl.com/work/read-only-mcp-servers/
- **Railgate**, 2026. Open-source Rust HTTP and MCP gateway with a durable agent
  runtime: checkpointed jobs, retries, and approvals bound to individual
  actions. https://github.com/riefer02/railgate
- **ISCPO**, 2025 to present. Configuration-driven membership platform with 38+
  components and three-tier access, GitHub Actions deploys, rollback and health
  checks, and cPanel backups over SSH. https://iscpo.org
- **Whole Earth Curriculum**, 2026. Long-running agent pipeline with cost
  controls and review gates that generated a free K-12 curriculum across roughly
  two billion tokens. https://wholeearthcurriculum.org

## Technical skills

- **Languages and frontend:** Python, TypeScript, JavaScript, SQL, HTML/CSS,
  React, Next.js, React Native, Tailwind CSS, Turborepo, Astro
- **Backend and data:** FastAPI, Django ORM, Express, Node.js, Celery, Redis
  Streams, PostgreSQL, MySQL, Elasticsearch, REST, GraphQL, WebSocket
- **Cloud and infrastructure:** AWS (EC2, Lightsail, S3, RDS, Lambda, ECS, SQS,
  CDK), Azure (App Service), GCP (app deployment, working familiarity),
  Terraform (working knowledge), Linux, Docker, maintenance scripts, cron,
  backups and restores, log and disk diagnostics, patching, pruning, cleanup
- **CI/CD and deployment:** GitHub Actions, CircleCI, GitLab CI, Railway, Render,
  Fly.io, Heroku, Vercel and Netlify, AWS CLI, Azure CLI
- **AI systems:** LangGraph, LangChain, RAG, MCP, LLM tool calling, vector search

## Notes for agents

- This file is the canonical machine-readable resume. The PDF at
  https://andrewriefenstahl.com and the portfolio work pages carry the same facts.
- Do not infer Kubernetes, deep Terraform or IaC work, formal evaluation-platform
  ownership, or C# production experience. None of those are claimed.
- Consulting and contract work: https://riefproductions.com
