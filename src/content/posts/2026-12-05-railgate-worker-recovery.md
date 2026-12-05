---
title: "What Happens When a Background Worker Dies Mid-Job?"
pubDate: 2026-12-05
description: "I killed a worker during a report job. A second Railgate worker resumed from a Postgres checkpoint. The audit trail shows what actually ran."
author: "Andrew Riefenstahl"
image:
  url: "@/assets/images/railgate-recovery-replay.png"
  alt: "The Railgate replay timeline with the original worker offline and a second worker claiming the job from its saved checkpoint."
tags:
  - "Railgate"
  - "Rust"
  - "Fault tolerance"
  - "Auditability"
  - "Observability"
  - "Agent infrastructure"
  - "PostgreSQL"
---

Three pages of records, two workers. The checkpoint for page one was in Postgres and the request for page two was already in flight. If the worker disappeared right there, how much of the job would [Railgate](https://github.com/riefer02/railgate) have to do again?

So I killed the worker. I left the container down until the other one finished.

This was a local run with the gateway, two runtime replicas, Postgres, and a test API serving synthetic records. You can [step through the captured events](/work/railgate/#worker-recovery) and open the evidence behind each step.

## What the surviving worker knew

Right after the crash, Postgres still said the job was running. That makes sense when you look at what the worker had done. It had claimed the job, retrieved two records, and stored the next cursor. The lease told the runtime how long that claim was good for. Once it expired, a sweep moved the job back to the queue. The second worker claimed the same job under a new lease and picked up from the stored cursor.

Four requests for three pages. That's the part worth looking at. The first request had no cursor, the next two used cursor `1`, and the last used cursor `2`. The checkpoint already counted page one. The new worker requested page two again with the same idempotency key, then went on to page three. Six records, with the original container still down.

In this run, the surviving worker claimed the job 5.6 seconds after I sent the kill signal, and the job finished 12.4 seconds after admission. The local configuration used a five-second lease and a two-second sweep interval. Those measurements describe this one run. A deployment would tune its lease, renewals, and sweep cadence against the latency and failure patterns it sees.

There's a detail here that I like. Say the first worker was hung and comes back with lease `1` after the second worker has claimed lease `2`. Postgres rejects the old worker's attempt to save progress. That protects Railgate's records. If the connector is charging a card or provisioning an account, I still want to know what happens when the *other* system gets the same request twice. That's a test I'd run against the actual integration.

## A lost worker and an unavailable upstream are different failures

Then I wanted to see what happened when the worker was fine and the API it was talking to was having a bad day. I set the test API to return HTTP 503. The worker recorded the failure and put the job back in the queue with a retry time. I restored the test API, and the second attempt completed. You can see both moments in the [retry replay](/work/railgate/#upstream-retry).

That distinction matters in production. Lease expiry recovers work from a worker that can no longer renew its claim. Backoff gives a dependency time to recover. Each retry still consumes part of the attempt budget. A permanent error or repeated transient errors can end the job, which gives operators a failure to investigate.

## What happens when an action needs a decision

For a separate [approval-gated read](/work/railgate/#approval-gate), the interesting number was zero. That's how many calls the test API had received while the approval was waiting. Once a separate test identity approved it, the runtime used that decision and made one read. The approval feed recorded the whole sequence.

The useful part is that approval is tied to the action the runtime prepared. It can record what was requested, who decided, and which execution consumed the decision. The fixture uses a read that finishes in a single page. It demonstrates the approval lifecycle with synthetic identities and records.

## How I know what actually ran

The job turned green, which is nice. But if I'm looking at a possible duplicate charge or trying to figure out who approved a change, a green job is a pretty thin answer. I want to see what was allowed, what ran, and how it ended.

For this replay, I put the runtime's job journal next to the checkpoint and the test API's request history. That's how I could tell the second worker retried cursor `1` with the same idempotency key. In the approval run, the feed tied the reviewer's decision to the action that used it and recorded the result. You can open the captured evidence under each step in the [replay](/work/railgate/).

The gateway has a separate record for tool admission. On routes that opt in, it writes a hash-chained entry to the run's call ledger before dispatching a tool call. The entry records the decision, the rule that fired, and where the call fell in sequence. If the ledger write fails, the call stops there. Route and credential changes have their own verifiable audit chain. The ordinary request audit is batched, with metrics for dropped records when its queue fills. [Call ledger design](https://github.com/riefer02/railgate/blob/3ea45b40e593d7729bf2470d3a042ec89c2ded91/docs/adr/0007-call-ledger.md) · [Gateway audit records](https://github.com/riefer02/railgate/blob/3ea45b40e593d7729bf2470d3a042ec89c2ded91/README.md#audit-trail)

And then there's the question of where the time went. Railgate carries trace context through the gateway and saves the parent trace and span IDs with the job. With OpenTelemetry export configured, the runtime's job span can continue that trace after the admitting HTTP request finishes. I'd use the trace to see where the job spent its time, then check the ledger and approval records to see who was allowed to do what. The public replay shows the recorded job and approval events. [Observability and evidence contract](https://github.com/riefer02/railgate/blob/3ea45b40e593d7729bf2470d3a042ec89c2ded91/docs/observability-evidence.md)

## How the pieces fit together

The **gateway** handles the request boundary. It authenticates callers, resolves routes, checks scopes and limits, and proxies traffic to configured upstreams. The **runtime** owns long-running work. It records job state and checkpoints, hands work to lease-based workers, and records approvals and outcomes. The services have separate databases in the reference architecture. In this test I used two logical databases on one local Postgres instance.

That split lets a request get an answer quickly while the actual work takes its time. A worker can disappear and a replacement can read the durable state. Operators can inspect the journal even after the process that started the job is gone.

The run tests recovery from one worker loss, with a healthy replica and reachable Postgres. The gateway in this fixture routes to a single runtime API. A deployment that needs its job API to stay available through the same failure also needs routing across healthy API replicas. Database availability, backups, and restore tests are separate operating concerns.

## Where I would use this

Say an overnight reconciliation job gets through twenty pages and an API goes down. When I look at that job the next morning, I want to know where it stopped, whether it picked back up, and if somebody needs to step in. That's the kind of workflow I'd start with. A customer data export or a big internal report has the same shape.

For workflows that change something important, such as provisioning access or writing back to a finance system, the human decision needs to be tied to the exact action. Before adding writes I would choose one connector, confirm the destination's idempotency behavior, define who may approve it, and practice reconciling an outcome when the response gets lost.

I would start an integration by picking a single workflow with a real owner. Then I would run it against representative test data and rehearse the failures the team is likely to see. If you'd like to do that with an existing API or internal tool, [get in touch through Rief Productions](https://riefproductions.com/services/ai-agent-integration/).

## Reproduce it

The [interactive replay](/work/railgate/) links to the exact source revision and includes a downloadable JSON record. Railgate's [chaos stack documentation](https://github.com/riefer02/railgate/blob/3ea45b40e593d7729bf2470d3a042ec89c2ded91/docs/chaos.md) includes local smoke tests for checkpoint resume, retry limits, approval behavior, and duplicate work across replicas.
