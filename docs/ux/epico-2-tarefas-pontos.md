# Épico 2 — Tarefas e Pontos: UX Spec

Smallest end-to-end vertical slice: create task → assign to member → assignee marks done → points awarded and visible.

Scope note: this is the minimal slice. No task editing, deletion, recurrence, filters, or leaderboard — those are future epics. Only what's needed to prove the loop works.

---

## 1. Screen Inventory

| Screen | Purpose |
|---|---|
| `TaskList` | Home view listing all household tasks; entry point to create, view, and complete tasks. |
| `TaskCreate` | Form to create a new task and assign it to a household member. |
| `TaskDetail` | Read-only view of one task's info, with the primary action to mark it done (if assignee). |
| `TaskCompleteConfirm` | Lightweight confirmation step before a task is marked done and points are awarded. |
| `PointsAwardedFeedback` | Transient success feedback showing points earned after completion. |

Everything lives inside one flow; no separate "points history" or "profile" screen in this slice — the awarded points surface inline (`PointsBadge` on `TaskList`/`TaskDetail`).

---

## 2. Navigation Flow

```
TaskList
  │
  ├──[+ new task]──────────────► TaskCreate ──[save]──► back to TaskList (new TaskCard visible)
  │                                   │
  │                                [cancel]
  │                                   │
  │                                   ▼
  │                               TaskList
  │
  └──[select TaskCard]────────► TaskDetail
                                    │
                              [mark as done]
                              (only if current
                               user = assignee)
                                    │
                                    ▼
                          TaskCompleteConfirm
                                    │
                              [confirm]
                                    │
                                    ▼
                          PointsAwardedFeedback
                          (auto-dismiss / overlay)
                                    │
                                    ▼
                          back to TaskList
                          (TaskCard now shows
                           "done" state + points)
```

Back navigation: `TaskCreate` and `TaskDetail` both return to `TaskList`. `TaskCompleteConfirm` is a modal/step over `TaskDetail`, not a new stack route — cancel returns to `TaskDetail` unchanged.

---

## 3. Screens

### 3.1 TaskList

**Purpose:** Household member sees all tasks at a glance, distinguishes open vs. done, and starts the create flow.

**Layout (top to bottom):**
1. `ScreenHeader` — title ("Tasks"), `PointsBadge` for current user's total pinned top-right (visible/glanceable, not primary focus).
2. `CreateTaskButton` — prominent, top of list or floating (phone/tablet) / inline in header row (TV, since no FAB pattern on 10-foot UI).
3. `TaskCard` list — one per task, each showing: task title, `AssigneeTag` (avatar/initials + name), status indicator (open/done), `PointsBadge` (points value for that task, muted if not yet earned).
4. Empty state illustration + CTA when list has zero tasks.

**States:**
- Loading: skeleton list of 3–4 placeholder `TaskCard` shapes.
- Empty: `EmptyState` component — message + `CreateTaskButton` as primary CTA.
- Error: `ErrorState` component — message + `RetryButton`.
- Success (populated): list of `TaskCard`s, sorted open-first then done.

**Copy keys:**
- `task_list.title`
- `task_list.points_badge_label`
- `task_list.create_task_button`
- `task_list.empty_title`
- `task_list.empty_description`
- `task_list.empty_cta`
- `task_list.error_title`
- `task_list.error_retry`
- `task_list.task_status_open`
- `task_list.task_status_done`
- `task_list.assignee_label`

**Responsive/platform notes:**
- Phone: single-column list, `CreateTaskButton` as floating action button bottom-right.
- Tablet: same single-column list but wider `TaskCard` with more horizontal padding; optionally two-column grid if width allows (layout decision left to front-end breakpoint, not a hard requirement here).
- TV: `CreateTaskButton` moves inline into `ScreenHeader` (no FAB — FABs are a touch pattern, not reachable/obvious with a remote). `TaskCard` list becomes D-pad navigable: vertical focus traversal, each `TaskCard` shows a visible focus ring/scale-up state. Default focus lands on the first `TaskCard` (or `CreateTaskButton` if list is empty). Cards must be large enough to read from 10 feet — increase padding/font-size vs. phone.

---

### 3.2 TaskCreate

**Purpose:** Create a task and assign it to a household member in one step.

**Layout (top to bottom):**
1. `ScreenHeader` — title ("New Task"), `CloseButton` (cancel, top-left or top-right per platform convention).
2. `TaskTitleInput` — text field, required.
3. `AssigneePicker` — list/select of household members, required, single-select.
4. `PointsValueInput` — numeric input or stepper for points value assigned to the task (defaults to a standard value, editable).
5. `SaveTaskButton` — primary action, disabled until title + assignee are filled.

**States:**
- Loading: `AssigneePicker` shows skeleton rows while household members list loads.
- Empty: N/A (form always renders once member list is fetched) — but if household has zero other members, `AssigneePicker` shows an inline message that at least one member is needed.
- Error: inline field-level error under `TaskTitleInput` (required) and under `AssigneePicker` (required); submit error banner (e.g. network failure) at top of form.
- Success: on save, screen dismisses back to `TaskList`; no dedicated success screen (the new `TaskCard` appearing is the confirmation).

**Copy keys:**
- `task_create.title`
- `task_create.close_button`
- `task_create.task_title_label`
- `task_create.task_title_placeholder`
- `task_create.task_title_required_error`
- `task_create.assignee_label`
- `task_create.assignee_placeholder`
- `task_create.assignee_required_error`
- `task_create.assignee_empty_household_message`
- `task_create.points_value_label`
- `task_create.save_button`
- `task_create.submit_error`

**Responsive/platform notes:**
- Phone/tablet: standard vertical form, native keyboard for `TaskTitleInput`, `AssigneePicker` opens as a bottom sheet or inline dropdown.
- Tablet: same form, centered with a max content width rather than edge-to-edge (avoid overly long input lines).
- TV: form fields become D-pad focusable stops in top-to-bottom order: `TaskTitleInput` → `AssigneePicker` → `PointsValueInput` → `SaveTaskButton` → `CloseButton`. `TaskTitleInput` on TV requires on-screen keyboard invocation (confirm with select button) — flag this as a heavier interaction than phone; consider voice-to-text if platform supports it (note for front-end/product, not decided here). `AssigneePicker` on TV renders as a focusable horizontal or vertical list of member cards (not a native dropdown, which assumes touch/mouse) — each member card focusable and large enough to read from a distance.

---

### 3.3 TaskDetail

**Purpose:** Show full task info; let the assignee mark it done.

**Layout (top to bottom):**
1. `ScreenHeader` — task title, `CloseButton`/back.
2. `TaskMetaSection` — `AssigneeTag`, status indicator, `PointsBadge` (points value, earned/pending state).
3. `MarkDoneButton` — primary action, visible only when current user = assignee and task is still open. Hidden/replaced with a static "done" label if task already completed or if viewer isn't the assignee.

**States:**
- Loading: skeleton for `TaskMetaSection`.
- Empty: N/A (detail always tied to an existing task).
- Error: `ErrorState` — task failed to load, with `RetryButton`.
- Success: full detail rendered. Two success sub-states:
  - Open + viewer is assignee → `MarkDoneButton` shown.
  - Open + viewer is not assignee, or already done → `MarkDoneButton` hidden, replaced by a passive `task_detail.status_readonly_note`.

**Copy keys:**
- `task_detail.title`
- `task_detail.assignee_label`
- `task_detail.points_label`
- `task_detail.status_open`
- `task_detail.status_done`
- `task_detail.status_readonly_note`
- `task_detail.mark_done_button`
- `task_detail.error_title`
- `task_detail.error_retry`

**Responsive/platform notes:**
- Phone/tablet: `MarkDoneButton` full-width or bottom-anchored, large touch target.
- TV: `MarkDoneButton` is the default/first focus target when it's present and actionable (reduces remote navigation since it's the primary reason to open the screen). Must have a clearly visible focus state distinct from the flat 10-foot background.

---

### 3.4 TaskCompleteConfirm

**Purpose:** One extra step to prevent accidental "done" taps/clicks that award points irreversibly (no undo in this slice).

**Layout (top to bottom):**
1. `ConfirmDialog` — title, short body text restating task name and points to be awarded.
2. `ConfirmButton` (primary) and `CancelButton` (secondary), side by side or stacked depending on platform.

**States:**
- Loading: `ConfirmButton` shows inline spinner/disabled state while the completion request is in flight.
- Empty: N/A.
- Error: inline error text in the dialog (e.g. "couldn't complete task, try again") with `ConfirmButton` re-enabled to retry.
- Success: dialog dismisses, transitions to `PointsAwardedFeedback`.

**Copy keys:**
- `task_complete_confirm.title`
- `task_complete_confirm.body`
- `task_complete_confirm.confirm_button`
- `task_complete_confirm.cancel_button`
- `task_complete_confirm.submit_error`

**Responsive/platform notes:**
- Phone/tablet: modal dialog, centered, dismissible by tapping outside or `CancelButton`.
- TV: modal must trap D-pad focus (no "tap outside to dismiss" — there's no pointer). Focus opens on `ConfirmButton` (the expected happy path) with `CancelButton` reachable via a single D-pad move; back/menu remote button also maps to cancel.

---

### 3.5 PointsAwardedFeedback

**Purpose:** Confirms the points were awarded — the payoff moment of the loop.

**Layout (top to bottom):**
1. `PointsAwardedBanner` — large `PointsBadge`-style display of points earned (e.g. "+10"), task title for context.
2. Implicit auto-dismiss after a short delay, or explicit `DismissButton` — no blocking required action.

**States:**
- Loading: N/A (only shown after successful award).
- Empty: N/A.
- Error: N/A — if the award call fails, that error is surfaced back on `TaskCompleteConfirm` instead; this screen only renders on confirmed success.
- Success: only state — the banner itself is the success state.

**Copy keys:**
- `points_awarded_feedback.title`
- `points_awarded_feedback.points_earned_label`
- `points_awarded_feedback.dismiss_button`

**Responsive/platform notes:**
- Phone/tablet: can be a toast/banner overlay, auto-dismiss ~2–3s.
- TV: avoid pure auto-dismiss-only with no way to confirm — add a visible, focusable `DismissButton` (or map to any remote key) since timing-based UI is harder to react to from a couch at a distance; don't rely solely on a timeout on TV.

---

## 4. Reusable Components (name → role)

| Component | Role |
|---|---|
| `ScreenHeader` | Title bar with optional back/close action, shared across screens. |
| `TaskCard` | Summary row/tile for a task in `TaskList` (title, assignee, status, points). |
| `AssigneeTag` | Small label showing a member's name/initials as the task's assignee. |
| `PointsBadge` | Compact display of a points value (per-task or user total). |
| `CreateTaskButton` | Entry point action to start `TaskCreate`. |
| `TaskTitleInput` | Text input for task title. |
| `AssigneePicker` | Selectable list of household members for assignment. |
| `PointsValueInput` | Numeric input/stepper for a task's point value. |
| `SaveTaskButton` | Primary submit action on `TaskCreate`. |
| `TaskMetaSection` | Grouped display of assignee, status, and points on `TaskDetail`. |
| `MarkDoneButton` | Primary action for the assignee to complete a task. |
| `ConfirmDialog` | Generic confirm/cancel modal shell, used by `TaskCompleteConfirm`. |
| `ConfirmButton` / `CancelButton` | Paired actions inside `ConfirmDialog`. |
| `PointsAwardedBanner` | Success payoff display after points are awarded. |
| `DismissButton` | Explicit close action for transient feedback (required on TV). |
| `EmptyState` | Generic empty-list placeholder (icon/message/CTA slot). |
| `ErrorState` | Generic error placeholder (message + `RetryButton` slot). |
| `RetryButton` | Retry action used inside `ErrorState`. |
| `CloseButton` | Generic back/close action for headers and dialogs. |

---

## 5. Cross-Cutting Responsive/Platform Notes

- **Focus order (TV):** every screen must define an explicit top-to-bottom, left-to-right D-pad focus order; the default landed focus should be the most likely next action (first `TaskCard`, `MarkDoneButton` when actionable, `ConfirmButton` in confirm dialogs). Never leave initial focus unset on TV.
- **No hover/tap-outside-to-dismiss on TV:** all TV dismiss/cancel affordances need an explicit focusable element or remote back-button mapping — never rely on click-outside or hover-only affordances.
- **Target sizing:** TV targets (`TaskCard`, buttons) need larger minimum height/padding and a visible focus state (outline or scale) since there's no cursor precision; phone/tablet rely on touch target minimums instead.
- **FAB pattern is phone/tablet-only:** `CreateTaskButton` is a floating action button on phone/tablet but must be relocated inline into `ScreenHeader` on TV.
- **On-screen keyboard cost (TV):** any text entry (`TaskTitleInput`) is materially slower on TV (remote-driven on-screen keyboard); keep required text input minimal in this slice (title only) and prefer picker/stepper controls (`AssigneePicker`, `PointsValueInput`) wherever the value is enumerable.
- **Auto-dismiss timing:** treat any auto-dismissing UI (`PointsAwardedFeedback`) as TV-risky — always pair with a manual `DismissButton`/remote-key fallback rather than timing alone.
- **Copy keys:** all keys above follow `screen_name.element_or_state` snake_case, namespaced per screen file (`task_list.*`, `task_create.*`, `task_detail.*`, `task_complete_confirm.*`, `points_awarded_feedback.*`), consistent with the locked i18n convention.
