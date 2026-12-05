---
title: "What Happens When a Railgate Worker Dies Mid-Job?"
pubDate: 2026-12-05
description: "I killed a Rust worker after it saved a checkpoint. Here is how Railgate's surviving worker took over, what the evidence shows, and where the design fits."
author: "Andrew Riefenstahl"
image:
  url: "@/assets/images/railgate-recovery-replay.png"
  alt: "The Railgate replay timeline with the original worker offline and a second worker claiming the job from its saved checkpoint."
tags:
  - "Railgate"
  - "Rust"
  - "Fault tolerance"
  - "Agent infrastructure"
  - "PostgreSQL"
---

A worker dying in the middle of a job raises a practical question. How much work do you have to do again? I wanted to see what [Railgate](https://github.com/riefer02/railgate) would do when the worker disappeared at the worst point for a paginated read. It had finished one page and saved its progress. The next request was already in flight.

I ran the gateway and two runtime replicas against a local Postgres database and a test upstream serving synthetic records. I killed the container that owned the job and left it down until the other one finished. You can [step through the captured events](/work/railgate/#worker-recovery) and open the evidence behind each step.

## What the surviving worker knew

The gateway admitted a report job. The first runtime worker claimed it, retrieved two records, and stored a checkpoint with the next cursor in Postgres. When I killed that worker, the job was still marked as running. Its lease was the runtime's way of knowing how long the original worker could still claim ownership. Once the lease expired, a sweep moved the job back to the queue. A healthy worker claimed the same job with a new lease and picked up from the stored cursor.

The upstream saw four requests. The first used no cursor, the next two used cursor `1`, and the last used cursor `2`. The duplicate request for cursor `1` used the same idempotency key. The first page stayed committed. The page that was in flight when I killed the worker was requested again. The job finished with six records across three pages while the original container was still down.

In this run, the surviving worker claimed the job 5.6 seconds after I sent the kill signal, and the job finished 12.4 seconds after admission. The local configuration used a five-second lease and a two-second sweep interval. Those measurements describe this one run. A deployment would tune its lease, renewals, and sweep cadence against the latency and failure patterns it sees.

Postgres also gives the runtime a way to reject stale updates. Claims advance a lease identifier, and checkpoint and completion writes have to match the current claim. If an old worker wakes up after ownership has moved, it cannot overwrite the new worker's progress. This protects the runtime's records. A connector that changes another system still needs that system to honor idempotency or support reconciliation. Anyone designing a payments or provisioning workflow should test that contract at the real boundary.

## A lost worker and an unavailable upstream are different failures

I ran a second job against an upstream configured to return HTTP 503. This time the worker was healthy and could record the failure itself. The runtime put the job back in the queue with a stored retry time. I restored the test upstream, and the second attempt completed. The [retry replay](/work/railgate/#upstream-retry) shows when the runtime scheduled the retry and when the test harness restored the dependency.

That distinction matters in production. Lease expiry recovers work from a worker that can no longer renew its claim. Backoff gives a dependency time to recover. Each retry still consumes part of the attempt budget. A permanent error or repeated transient errors can end the job, which gives operators a failure to investigate.

## What happens when an action needs a decision

I also recorded a separate [approval-gated read](/work/railgate/#approval-gate). The runtime recorded an approval request and held the action. I checked the upstream and found zero calls. A separate test identity approved it. The approval feed then recorded the decision, consumption, and successful outcome. The mock upstream received one read.

The useful part is that approval is tied to the action the runtime prepared. It can record what was requested, who decided, and which execution consumed the decision. The fixture uses a read that finishes in a single page. It demonstrates the approval lifecycle with synthetic identities and records.

## How the pieces fit together

The **gateway** handles the request boundary. It authenticates callers, resolves routes, checks scopes and limits, and proxies traffic to configured upstreams. The **runtime** owns long-running work. It records job state and checkpoints, hands work to lease-based workers, and records approvals and outcomes. The services have separate databases in the reference architecture. In this test I used two logical databases on one local Postgres instance.

That split lets a request get an answer quickly while the actual work takes its time. A worker can disappear and a replacement can read the durable state. Operators can inspect the journal even after the process that started the job is gone.

The run tests recovery from one worker loss, with a healthy replica and reachable Postgres. The gateway in this fixture routes to a single runtime API. A deployment that needs its job API to stay available through the same failure also needs routing across healthy API replicas. Database availability, backups, and restore tests are separate operating concerns.

## Where I would use this

I would start with work that is worth finishing even if the original request or worker disappears. An overnight reconciliation job is a good example. It reads several pages of records, keeps its place, and can retry when an API is briefly down. The same pattern fits a customer data export or a large internal report.

For workflows that change something important, such as provisioning access or writing back to a finance system, the human decision needs to be tied to the exact action. Before adding writes I would choose one connector, confirm the destination's idempotency behavior, define who may approve it, and practice reconciling an outcome when the response gets lost.

I would start an integration by picking a single workflow with a real owner. Then I would run it against representative test data and rehearse the failures the team is likely to see. If you'd like to do that with an existing API or internal tool, [get in touch through Rief Productions](https://riefproductions.com/services/ai-agent-integration/).

## Reproduce it

The [interactive replay](/work/railgate/) links to the exact source revision and includes a downloadable JSON record. Railgate's [chaos stack documentation](https://github.com/riefer02/railgate/blob/3ea45b40e593d7729bf2470d3a042ec89c2ded91/docs/chaos.md) includes local smoke tests for checkpoint resume, retry limits, approval behavior, and duplicate work across replicas.
