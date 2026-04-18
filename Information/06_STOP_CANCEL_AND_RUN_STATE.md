# Stop, Cancel, and Generation Run-State

This document explains what happens when admin clicks Stop during generation.

## 1) Generation Run Identity

Each generation request uses a `generationRunId`.

Usage:
- registered at generation start
- used by cancel endpoint to mark cancellation request
- checked by engine at checkpoints

## 2) Stop Button Flow (UI)

When Stop is clicked on Generate page:

1. UI sends `POST /api/scheduling/generate/cancel` with `generationRunId`.
2. UI waits for server acknowledgment.
3. UI aborts active HTTP request locally.
4. UI returns to idle state and displays stop acknowledgment toast.

Button state handling:
- disabled while stop request is in-flight
- label changes to `Stopping...`

## 3) Cancel Endpoint

API:
- `POST /api/scheduling/generate/cancel`

Expected behavior:
- stores `cancel_requested = true`
- records cancellation timestamp
- returns ack payload containing cancellation timing fields

## 4) Engine Cancellation Checkpoints

Generation checks cancellation at multiple stages (not only once):

- post-validation
- post-context-load
- post-mode-prepare
- before strategy runs
- per-section and per-subject checkpoints
- before commit

If cancellation is detected, engine throws cancel code and API returns `409` with `cancelled: true`.

## 5) Run Status Lifecycle

Run states tracked in cancellation registry:

1. `pending`
2. `running`
3. `cancel_requested`
4. terminal states:
   - `completed`
   - `cancelled`
   - `failed`

For cancelled terminal state, system records:
- `cancel_requested_at`
- `cancel_acknowledged_at`
- `cancel_latency_ms`

## 6) In-Memory and Persistent Storage

Current registry supports:

1. In-memory fallback (always available)
2. Optional persistent table (`schedule_generation_runs`)

If persistent table is unavailable or schema mismatched, registry degrades to memory-only with warning logs.

## 7) Required SQL for Cross-Instance Reliability

Apply SQL file:
- `z_rulesToFollow/schedule_generation_runs.sql`

Why needed:
- memory-only cancellation is process-local
- persistent table allows cancellation signal visibility across instances

## 8) Operational Validation Checklist

To verify Stop behavior end to end:

1. Start a long generation run.
2. Click Stop once.
3. Confirm UI shows stopping state then idle.
4. Confirm cancel endpoint response contains ack fields.
5. Confirm generation response returns cancelled status (`409`).
6. Confirm no further entries are committed after cancellation acknowledgement.

## 9) Troubleshooting Notes

If Stop feels inconsistent:

1. ensure same `generationRunId` is passed in generate and cancel calls
2. verify SQL table exists in target Supabase project
3. inspect server logs for persistence fallback warnings
4. check whether generation finished before stop request reached server
