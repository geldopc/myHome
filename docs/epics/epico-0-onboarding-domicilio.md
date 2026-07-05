# Épico 0 — Onboarding e Domicílio

## Problem statement
Épico 2 assumes "an authenticated member of a household" as a starting precondition, but nothing in the backlog actually gets a user to that state. There is no story for signing in, no story for a household existing, and no story for a second person joining it. Without this epic, Épico 2 cannot be demoed by anyone other than a manually-seeded database row. Épico 0 builds the minimum path from "anonymous visitor" to "authenticated member of a household with at least one other member," so every later epic has real users and real households to operate on.

## Goals
- Let a user authenticate via Google or Apple OAuth (already decided — better-auth, `apps/gateway`) and land in the app with a session.
- Let an authenticated user create a household if they don't belong to one yet.
- Let that household owner bring in other members through a simple, shareable invite mechanism — no email service or push notifications required for MVP.
- Establish `Household` and `Member` as first-class entities in `apps/core`, matching the ownership split backend-developer already committed to (core owns "households, members").

## Non-goals (see Out of scope)
Multi-household membership, role/permission tiers beyond owner-vs-member, household settings/editing, removing or banning members, email-based invites with delivery tracking, and any push/notification hook for invite or join events are explicitly deferred.

## User stories

### US-1: A user signs in with Google or Apple
**Services:** gateway only
**tRPC:** none — OAuth handshake is handled by better-auth's own routes on `apps/gateway`, not a custom tRPC procedure
**NATS event:** none

As a new or returning user, I want to sign in with my Google or Apple account, so I don't need to manage a separate password for myHome.

**Acceptance criteria**
- Given I'm on the sign-in screen, when I choose Google or Apple, I complete the provider's OAuth flow and return to the app with an active session.
- On first sign-in, a user record is created (via better-auth's adapter); on return visits, the existing user is recognized and no duplicate is created.
- If the OAuth flow is cancelled or fails, I see a clear error state (via `t()`) and can retry — the app does not crash or get stuck on a blank screen.
- Once authenticated, the client holds a valid session/token that gateway attaches as a signed header on every subsequent request, per ADR-003 (core and gamification never see raw OAuth credentials).

### US-2: A newly authenticated user with no household creates one
**Services:** core (gateway passes through)
**tRPC:** `household.create` (gateway → core)
**NATS event:** none (nothing downstream reacts to household creation yet)

As an authenticated user who isn't part of any household, I want to create one with a name, so I have a space to invite my family/roommates into and start using the app.

**Acceptance criteria**
- Given I'm authenticated and have no household, when I submit a non-empty household name (1–60 chars), a household is created and I'm set as its owner and first member.
- After creation, I'm taken directly into the household's home screen — no intermediate empty state.
- A user who already belongs to a household cannot create a second one (button/flow is not offered — see Out of scope on multi-household).
- Validation errors surface as field-level messages via `t()`, no hardcoded strings.

### US-3: The household owner generates an invite code to add members
**Services:** core (gateway passes through)
**tRPC:** `household.createInvite` (gateway → core)
**NATS event:** none

As a household owner, I want a shareable code or link, so I can invite another person to join my household without needing their email or sending anything through the app.

**Acceptance criteria**
- Given I'm a member of a household, when I request an invite, core generates a short-lived, unique invite code (e.g. 6–8 alphanumeric characters) tied to my household.
- The invite code is shareable as plain text or a deep link (e.g. `myhome://join/{code}`) — sharing itself happens via the device's native share sheet, not an in-app messaging feature.
- The code has an expiration (e.g. 24–72 hours) and can be regenerated, invalidating the previous one.
- Any existing member (not just the owner) can generate an invite for MVP simplicity — role-gating invites to owners only is deferred (see Out of scope).

### US-4: A user joins a household using an invite code
**Services:** core (gateway passes through)
**tRPC:** `household.joinByInvite` (gateway → core)
**NATS event:** none

As an authenticated user with no household, I want to enter or open an invite code, so I become a member of that household and can see its tasks and points.

**Acceptance criteria**
- Given a valid, unexpired invite code, when I submit it, I'm added as a member of the corresponding household and redirected into it.
- An expired or invalid code returns a clear, translated error and does not add me to any household.
- A user who already belongs to a household cannot join another one via invite code (see Out of scope on multi-household) — the flow surfaces a clear error instead of silently no-op'ing.
- Joining is idempotent for the same user/household pair — resubmitting the same valid code while already a member does not create a duplicate membership.

### US-5: A household member sees who else is in the household
**Services:** core only
**tRPC:** `household.getMembers` (gateway → core)
**NATS event:** none

As a household member, I want to see the list of members in my household, so I know who I'm sharing tasks and points with.

**Acceptance criteria**
- Given I'm a member of a household, when I open the members view, I see each member's display name and avatar (sourced from their OAuth profile).
- The list is scoped strictly to my household.
- The list updates (via refetch) after a new member joins, without requiring app restart.
- Empty/single-member state (just me) is shown clearly, not as an error.

## New contracts required (flag for backend/frontend tracks)

**`packages/api-types` / gateway tRPC procedures (new):**
- `household.create` (core)
- `household.createInvite` (core)
- `household.joinByInvite` (core)
- `household.getMembers` (core)

**`packages/events` (NATS):** none. No downstream service reacts to household/member lifecycle events yet — gamification and notification have nothing to consume here. This may change in a later epic if, for example, notification needs to greet a new member, but that is explicitly out of scope now.

**Auth:** no new contracts — better-auth's built-in Google/Apple OAuth routes and session handling on `apps/gateway` are used as-is, per the locked stack decision. This epic only defines the product-level sign-in story, not the OAuth implementation.

## Out of scope (deferred to later epics)
- Multi-household membership (a user belonging to more than one household at a time).
- Role/permission tiers beyond owner-vs-member (e.g. admin, child accounts, restricted roles).
- Restricting invite generation to the household owner only (any member can invite for MVP).
- Removing, banning, or leaving a household.
- Editing household details (name, avatar/icon) after creation.
- Email-based invites, delivery tracking, or any notification/push hook on invite sent, invite accepted, or member joined.
- Account linking (e.g. same user signing in with both Google and Apple and merging identities).
- Onboarding tutorials, tooltips, or first-run product tours beyond the bare create/join flow.
- Household deletion.

## Demo script (what "done" looks like)
1. User A opens the app, signs in with Google, and lands on a "create or join a household" screen (no household yet).
2. User A creates a household named "The Smiths" and lands in its home screen as the sole member.
3. User A generates an invite code and shares it (e.g. copies it or sends via native share sheet).
4. User B opens the app, signs in with Apple, enters the invite code, and joins "The Smiths."
5. User A's members list refreshes and now shows both User A and User B.
6. This household and its two members are now valid preconditions for Épico 2's task/points flow.
