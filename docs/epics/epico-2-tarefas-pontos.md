# Épico 2 — Tarefas e Pontos

## Problem statement
Épico 1 delivers infrastructure but no user-visible behavior. myHome's core loop — a household assigns chores, someone does them, effort is rewarded — doesn't exist yet. Without it there is nothing to demo, and no vertical slice proving the gateway/core/gamification/NATS architecture actually works end to end. Épico 2 builds the smallest possible slice of that loop: create a task, complete a task, award points.

## Goals
- Prove the full stack works end to end: React Native client → gateway (tRPC) → core (task state) → NATS event → gamification (points ledger) → client reflects new balance.
- Ship the minimum task lifecycle needed to demo the product's premise (assign chores, earn points).
- Establish the event contract pattern (`packages/events`) that later epics (rewards, notifications, recurring tasks) will extend rather than redesign.

## Non-goals (see Out of scope)
Push notifications, recurring/scheduled tasks, rewards marketplace, task editing/deletion, due dates, task categories/photos, leaderboards, and multi-household support are explicitly deferred.

## User stories

### US-1: Create a household member can create a task
**Services:** core only
**tRPC:** `task.create` (gateway → core)
**NATS event:** none (task creation is internal to core; nothing downstream needs to react to it yet)

As a household member, I want to create a task with a title and a point value, so another member can pick it up and complete it.

**Acceptance criteria**
- Given I'm an authenticated member of a household, when I submit a task with a non-empty title and a point value (positive integer), a task is created with status `PENDING`.
- The task is scoped to my household — members of other households cannot see or create tasks in mine.
- Title is required (1–120 chars); point value is required (1–1000). Validation errors surface as field-level messages via `t()`, no hardcoded strings.
- The new task appears in the household's task list immediately after creation (optimistic or refetch).

### US-2: A household member views the list of open tasks
**Services:** core only
**tRPC:** `task.list` (gateway → core)
**NATS event:** none

As a household member, I want to see all pending tasks in my household, so I know what's available to do.

**Acceptance criteria**
- Given tasks exist in my household, when I open the task list, I see title and point value for each task with status `PENDING` or `COMPLETED`.
- Tasks are scoped strictly to my household.
- Empty state is shown (via `t()`) when no tasks exist.
- List works responsively on phone, tablet, and TV layouts (per project component rules).

### US-3: A household member completes a task
**Services:** core + gamification
**tRPC:** `task.complete` (gateway → core)
**NATS event:** new — `task.completed` (published by core, consumed by gamification)

As a household member, I want to mark a task as done, so I get credited with points for it.

**Acceptance criteria**
- Given a task with status `PENDING`, when I mark it complete, core sets its status to `COMPLETED` and records who completed it and when.
- A task already `COMPLETED` cannot be completed again (idempotent — second attempt returns a clear error, no duplicate event published).
- On successful completion, core publishes a `task.completed` event containing at minimum: `taskId`, `householdId`, `completedByMemberId`, `pointValue`, `completedAt`.
- The tRPC call returns success to the client without waiting on gamification — completion feedback in the UI must not block on point crediting (event is fire-and-forget from the gateway's perspective).

### US-4: Points are credited when a task is completed
**Services:** gamification only (triggered by NATS event from US-3)
**tRPC:** none (internal event consumer)
**NATS event:** consumes `task.completed`; no new event required for this story (a `points.awarded` event is deferred — see below)

As the system, when a `task.completed` event arrives, I want to credit the completing member's points ledger, so their balance reflects completed work.

**Acceptance criteria**
- Given a valid `task.completed` event, gamification appends an entry to the member's points ledger with the task's point value, `taskId`, and timestamp.
- Processing is idempotent by `taskId` — replaying the same event (e.g. NATS at-least-once redelivery) must not double-credit.
- If the event payload fails schema validation (Zod, `packages/events`), it is rejected/logged, not silently dropped, and does not crash the consumer.

### US-5: A household member views their point balance
**Services:** gamification only
**tRPC:** `points.getBalance` (gateway → gamification)
**NATS event:** none

As a household member, I want to see my current point balance, so I can track my progress.

**Acceptance criteria**
- Given I have ledger entries, when I open my profile/balance view, I see the sum of all my ledger entries for my household.
- Balance is 0 (not an error) when I have no ledger entries yet.
- Balance updates are visible after completing a task within a reasonable UI refresh (poll or refetch-on-focus; live push is out of scope — see below).

## New contracts required (flag for backend/frontend tracks)

**`packages/events` (Zod schemas, NATS):**
- `task.completed` — new event, published by core, consumed by gamification. Payload: `taskId`, `householdId`, `completedByMemberId`, `pointValue`, `completedAt`.

**`packages/api-types` / gateway tRPC procedures (new):**
- `task.create` (core)
- `task.list` (core)
- `task.complete` (core)
- `points.getBalance` (gamification)

No direct service-to-service HTTP calls are introduced; core → gamification communication is exclusively via the `task.completed` NATS event, consistent with the locked architecture.

## Out of scope (deferred to later epics)
- Push notifications when a task is created/completed or points are awarded.
- A dedicated `points.awarded` NATS event (gamification → notification) for real-time/push use cases.
- Rewards marketplace / spending points (cashbox spend-side logic).
- Recurring or scheduled tasks.
- Task editing, deletion, reassignment, or due dates.
- Task categories, photos/proof-of-completion, or comments.
- Leaderboards or cross-member comparisons.
- Multi-household membership per user.
- TV-specific interaction patterns beyond responsive layout (e.g. remote-control navigation polish).
- Undo/dispute flow for incorrectly completed tasks.

## Demo script (what "done" looks like)
1. Member A logs in, creates a task ("Take out trash", 10 points).
2. Member B logs in (same household), sees the task in the list, marks it complete.
3. Member B's point balance updates to reflect +10 points.
4. Re-completing the same task is rejected; balance does not change twice.
