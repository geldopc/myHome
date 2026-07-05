# Épico 0 — Onboarding e Domicílio: UX Spec

Smallest end-to-end vertical slice: sign in with Google/Apple → create a household or join one via invite code → land in the app with a household context. Includes viewing/managing household members and generating a shareable invite code.

Scope note: this is the minimal slice. No editing household name post-creation, no removing/kicking members, no role/permission management (admin vs. member), no multi-household switching — those are future epics. OAuth itself (the provider consent screen) is handled by better-auth and is out of scope for this spec; we only design the entry point and everything after the provider redirects back.

---

## 1. Screen Inventory

| Screen | Purpose |
|---|---|
| `SignIn` | Entry point; user chooses Google or Apple to authenticate. |
| `HouseholdChoice` | Post-auth fork: create a new household or join an existing one. |
| `HouseholdCreate` | Form to name a new household. |
| `HouseholdJoin` | Form to enter an invite code and join an existing household. |
| `HouseholdMembers` | List of current household's members; entry point to generate/share an invite code. |
| `InviteCodeShare` | Displays a generated invite code/link with a share action. |

Everything funnels into `HouseholdMembers`, which becomes the durable "home base" for household context — there's no separate settings screen for the household in this slice.

---

## 2. Navigation Flow

```
SignIn
  │
  [continue with Google / Apple]
  (OAuth handled by better-auth,
   not designed here)
  │
  ▼
HouseholdChoice ◄────────────────────────────┐
  │                                           │
  ├──[create a household]────► HouseholdCreate│
  │                                  │        │
  │                            [cancel]───────┘
  │                                  │
  │                             [save name]
  │                                  │
  │                                  ▼
  │                          HouseholdMembers
  │                          (new household,
  │                           only member = self)
  │
  └──[join a household]──────► HouseholdJoin
                                     │
                               [cancel]───────┐
                                     │         │
                             [submit code]     │
                                     │         │
                              (valid) │ (invalid)
                                     │    │
                                     │    └──► inline error, stays on HouseholdJoin
                                     ▼
                            HouseholdMembers
                            (joined household,
                             existing members visible)

HouseholdMembers
  │
  ├──[generate invite code]────► InviteCodeShare
  │                                    │
  │                              [share / copy]
  │                                    │
  │                              [done/close]
  │                                    │
  │                                    ▼
  │                            back to HouseholdMembers
  │
  └── (member list only, no further drill-down in this slice)
```

Back navigation: `HouseholdCreate` and `HouseholdJoin` both return to `HouseholdChoice` on cancel. `HouseholdChoice` has no back target — it's a mandatory fork after sign-in (a user who backs out of it is effectively signing out; treat back-button/gesture on this screen as a no-op or a sign-out confirmation, not a silent dead end). `InviteCodeShare` is a modal/step over `HouseholdMembers`, not a new stack route.

---

## 3. Screens

### 3.1 SignIn

**Purpose:** First screen for an unauthenticated user; starts the OAuth handoff.

**Layout (top to bottom):**
1. App identity mark/wordmark, centered, no `ScreenHeader` (this is the pre-auth landing screen, not a stack screen).
2. Short one-line value copy (what the app is for).
3. `GoogleSignInButton` — primary provider action.
4. `AppleSignInButton` — primary provider action (required alongside Google on iOS per platform guidelines; still offered on Android/TV for account continuity).
5. Legal footnote (terms/privacy) — small, non-interactive-focus text.

**States:**
- Loading: N/A pre-auth; once a provider button is tapped, that button shows an inline spinner and both buttons disable until the OAuth flow returns or is cancelled.
- Empty: N/A.
- Error: inline banner above the buttons if the OAuth flow fails/is cancelled (e.g. "sign-in was cancelled" or "couldn't sign in, try again") — user stays on `SignIn`.
- Success: navigates to `HouseholdChoice` (new user) — see Section 4 for the "returning user with existing household" case, which is out of this epic's primary path but must not dead-end (returning users skip straight past `HouseholdChoice` into their household's `HouseholdMembers`/home).

**Copy keys:**
- `sign_in.value_prop`
- `sign_in.google_button`
- `sign_in.apple_button`
- `sign_in.legal_footnote`
- `sign_in.error_cancelled`
- `sign_in.error_generic`

**Responsive/platform notes:**
- Phone/tablet: buttons stacked, centered column, max content width on tablet.
- TV: see Section 5 — TV does not attempt OAuth in this slice; `SignIn` on TV is replaced by a different screen state entirely (not the same layout with focus added). Documented as `SignInTVGate` behavior under Cross-Cutting Notes.

---

### 3.2 HouseholdChoice

**Purpose:** Mandatory fork for a newly authenticated user with no household yet: create or join.

**Layout (top to bottom):**
1. `ScreenHeader` — title ("Set up your household"), no back/close action (see flow note above).
2. Short supporting copy explaining the two paths.
3. `CreateHouseholdButton` — primary action, opens `HouseholdCreate`.
4. `JoinHouseholdButton` — secondary action, opens `HouseholdJoin`.

**States:**
- Loading: N/A (static choice screen).
- Empty: N/A.
- Error: N/A (no data fetch on this screen itself).
- Success: N/A (this screen doesn't submit anything; it only routes).

**Copy keys:**
- `household_choice.title`
- `household_choice.description`
- `household_choice.create_button`
- `household_choice.join_button`

**Responsive/platform notes:**
- Phone/tablet: two stacked buttons, centered column.
- TV: two buttons rendered as large, D-pad focusable cards/blocks rather than slim buttons (10-foot legibility); default focus on `CreateHouseholdButton`. See Section 5 for whether TV reaches this screen at all in this slice.

---

### 3.3 HouseholdCreate

**Purpose:** Name a new household and create it.

**Layout (top to bottom):**
1. `ScreenHeader` — title ("Name your household"), `CloseButton` (returns to `HouseholdChoice`).
2. `HouseholdNameInput` — text field, required.
3. `CreateHouseholdSubmitButton` — primary action, disabled until name is filled.

**States:**
- Loading: `CreateHouseholdSubmitButton` shows inline spinner/disabled while the create request is in flight.
- Empty: N/A (single input form).
- Error: inline field-level error under `HouseholdNameInput` (required, or max-length if enforced); submit error banner at top of form for network/server failures.
- Success: navigates directly to `HouseholdMembers` for the new household — no intermediate confirmation screen.

**Copy keys:**
- `household_create.title`
- `household_create.close_button`
- `household_create.name_label`
- `household_create.name_placeholder`
- `household_create.name_required_error`
- `household_create.submit_button`
- `household_create.submit_error`

**Responsive/platform notes:**
- Phone/tablet: standard vertical form, native keyboard.
- Tablet: centered with max content width.
- TV: `HouseholdNameInput` → `CreateHouseholdSubmitButton` → `CloseButton` as the D-pad focus order. Text entry on TV requires on-screen keyboard invocation — same heavier-interaction caveat as `TaskTitleInput` in Épico 2; household naming is a one-time, low-frequency action so the cost is acceptable, but flag for product/front-end whether voice-to-text is worth supporting here first (this is a natural pilot screen for it, being short single-line text).

---

### 3.4 HouseholdJoin

**Purpose:** Enter an invite code to join an existing household.

**Layout (top to bottom):**
1. `ScreenHeader` — title ("Join a household"), `CloseButton` (returns to `HouseholdChoice`).
2. `InviteCodeInput` — text field, required, formatted/masked for the expected code pattern (e.g. fixed-length alphanumeric).
3. `JoinHouseholdSubmitButton` — primary action, disabled until code meets expected format.

**States:**
- Loading: `JoinHouseholdSubmitButton` shows inline spinner/disabled while the join request validates the code.
- Empty: N/A (single input form).
- Error: inline error under `InviteCodeInput` for invalid/expired/unknown code ("this code isn't valid" style message) and for already-a-member edge case; submit error banner for network/server failures.
- Success: navigates directly to `HouseholdMembers` for the joined household.

**Copy keys:**
- `household_join.title`
- `household_join.close_button`
- `household_join.code_label`
- `household_join.code_placeholder`
- `household_join.code_invalid_error`
- `household_join.code_already_member_error`
- `household_join.submit_button`
- `household_join.submit_error`

**Responsive/platform notes:**
- Phone/tablet: standard vertical form, native keyboard (consider auto-uppercase/auto-format if the code convention calls for it — decision for front-end/product, not fixed here).
- TV: `InviteCodeInput` → `JoinHouseholdSubmitButton` → `CloseButton` D-pad focus order. Same on-screen-keyboard cost caveat as `HouseholdCreate`; a short fixed-length code is actually one of the better TV text-entry candidates (short, no free text), but still non-trivial with a remote.

---

### 3.5 HouseholdMembers

**Purpose:** Household member sees who else is in the household and can generate an invite code to bring in more people. Acts as the landing/home-base screen once a household exists.

**Layout (top to bottom):**
1. `ScreenHeader` — title (household name), no back action (this is a root/home screen once household context exists).
2. `InviteMemberButton` — prominent action to generate/share an invite code, opens `InviteCodeShare`.
3. `MemberCard` list — one per household member, each showing: avatar/initials, display name, "you" indicator for the current user.
4. Empty state: not applicable in the strict sense (a household always has at least the creator), but the list should read naturally with just one `MemberCard` (self) right after creation.

**States:**
- Loading: skeleton list of 2–3 placeholder `MemberCard` shapes.
- Empty: N/A (always at least self as a member).
- Error: `ErrorState` component — message + `RetryButton`.
- Success (populated): list of `MemberCard`s, self pinned first or clearly tagged.

**Copy keys:**
- `household_members.title`
- `household_members.invite_button`
- `household_members.you_tag`
- `household_members.error_title`
- `household_members.error_retry`

**Responsive/platform notes:**
- Phone: single-column list, `InviteMemberButton` pinned near the top (not a FAB — this isn't a frequent creation action like tasks, so a floating pattern isn't warranted).
- Tablet: same list, wider `MemberCard` with more horizontal padding.
- TV: `InviteMemberButton` inline in `ScreenHeader` row; `MemberCard` list D-pad navigable, default focus on `InviteMemberButton` if the household has only one member (self) since inviting is the obvious next action, otherwise default focus on the first `MemberCard`.

---

### 3.6 InviteCodeShare

**Purpose:** Display a freshly generated invite code and let the user share it.

**Layout (top to bottom):**
1. `ScreenHeader` or dialog title — title ("Invite to household"), `CloseButton`.
2. `InviteCodeDisplay` — large, legible rendering of the code (and/or QR code if supported — flagged as an option, not required in this slice).
3. `CopyCodeButton` — copies code to clipboard, shows transient confirmation (e.g. label change to "Copied").
4. `ShareCodeButton` — invokes native share sheet (phone/tablet) with the code/link.

**States:**
- Loading: skeleton/spinner while the code is being generated (brief, on-open).
- Empty: N/A.
- Error: inline error + `RetryButton` if code generation fails.
- Success: code displayed, ready to copy/share. Re-opening this screen may reuse an existing active code or generate a new one — decision left to backend/product (not a UX concern here), but the screen should read identically either way.

**Copy keys:**
- `invite_code_share.title`
- `invite_code_share.close_button`
- `invite_code_share.code_label`
- `invite_code_share.copy_button`
- `invite_code_share.copy_confirmation`
- `invite_code_share.share_button`
- `invite_code_share.error_title`
- `invite_code_share.error_retry`

**Responsive/platform notes:**
- Phone/tablet: modal/bottom-sheet presentation, `ShareCodeButton` opens the OS share sheet.
- TV: `ShareCodeButton` is not viable as designed (no native share sheet target on TV, no clipboard-paste destination for the user to act on). TV should show `InviteCodeDisplay` only, sized very large (10-foot legible), framed as "tell this code to the person joining" or "scan this QR code" rather than copy/share — treat `CopyCodeButton`/`ShareCodeButton` as phone/tablet-only components on this screen, replaced by nothing (display-only) on TV. Default focus lands on `CloseButton` since there's no other actionable element.

---

## 4. Reusable Components (name → role)

| Component | Role |
|---|---|
| `ScreenHeader` | Title bar with optional back/close action, shared across screens (reused from Épico 2). |
| `CloseButton` | Generic back/close action for headers and dialogs (reused from Épico 2). |
| `GoogleSignInButton` / `AppleSignInButton` | Provider entry-point actions on `SignIn`; trigger the better-auth OAuth flow. |
| `CreateHouseholdButton` / `JoinHouseholdButton` | Fork actions on `HouseholdChoice`. |
| `HouseholdNameInput` | Text input for naming a new household. |
| `CreateHouseholdSubmitButton` | Primary submit action on `HouseholdCreate`. |
| `InviteCodeInput` | Text input for entering an invite code to join a household. |
| `JoinHouseholdSubmitButton` | Primary submit action on `HouseholdJoin`. |
| `InviteMemberButton` | Entry point action to generate/share an invite code, from `HouseholdMembers`. |
| `MemberCard` | Summary row/tile for a household member (avatar/initials, name, "you" tag). |
| `InviteCodeDisplay` | Large, legible rendering of a generated invite code (and optionally QR code). |
| `CopyCodeButton` | Copies the invite code to clipboard (phone/tablet only). |
| `ShareCodeButton` | Invokes native share sheet for the invite code (phone/tablet only). |
| `EmptyState` | Generic empty-list placeholder (icon/message/CTA slot) — reused from Épico 2; not needed for `HouseholdMembers` itself but kept available for future household-scoped lists. |
| `ErrorState` | Generic error placeholder (message + `RetryButton` slot), reused from Épico 2. |
| `RetryButton` | Retry action used inside `ErrorState`, reused from Épico 2. |

No new generic primitives were needed beyond what Épico 2 already established (`ScreenHeader`, `CloseButton`, `EmptyState`, `ErrorState`, `RetryButton` are reused by name).

---

## 5. Cross-Cutting Responsive/Platform Notes

- **TV and OAuth — open question, not assumed solved:** in-app-browser OAuth flows (the standard mobile/web pattern better-auth relies on) are frequently awkward or partially unsupported on Android TV and effectively unavailable in a standard in-app form on Apple TV (tvOS has no general-purpose in-app browser/WebView-based auth UX comparable to phone; Android TV's browser/WebView OAuth support is inconsistent across devices and launchers). **This spec does not assume Google/Apple OAuth-in-app-browser works on TV.** This is flagged as an open question for engineering to validate against better-auth's actual TV/WebView support (or lack thereof) before any TV sign-in UI is built.
- **Decision for this slice: TV is view-only for onboarding; account creation happens on phone/tablet first.** Concretely: `SignIn`, `HouseholdChoice`, `HouseholdCreate`, and `HouseholdJoin` are **not implemented on TV** in this epic. A user opening the app on TV without an existing session sees a distinct `SignInTVGate` screen (not listed as a full screen above since it carries no form logic) with copy directing them to sign in on their phone/tablet first (e.g. "Open myHome on your phone to sign in"), and no provider buttons at all. Rationale: (1) avoids shipping a broken or unverified OAuth path on a platform where consent-screen redirects and callback handling are least reliable; (2) matches how most TV apps in this category (household/media/casting apps) onboard — phone-first account setup, TV as a secondary display once authenticated; (3) keeps this slice shippable without blocking on a TV-specific OAuth spike. This should be revisited once engineering confirms what better-auth actually supports on react-native-tvos.
- **TV after authentication:** once a session exists (created on phone/tablet), `HouseholdMembers` and `InviteCodeShare` **are** implemented on TV as described in Sections 3.5/3.6 — viewing household members and displaying (not sharing) an invite code are read-oriented and don't depend on OAuth working in-app.
- **Focus order (TV):** every implemented TV screen must define an explicit top-to-bottom D-pad focus order; default focus should be the most likely next action (`CreateHouseholdButton` on `HouseholdChoice` if TV onboarding is later enabled, `InviteMemberButton` or first `MemberCard` on `HouseholdMembers`, `CloseButton` on `InviteCodeShare`). Never leave initial focus unset.
- **No hover/tap-outside-to-dismiss on TV:** consistent with Épico 2 — all TV dismiss/close affordances need an explicit focusable element or remote back-button mapping.
- **Target sizing:** TV targets (`MemberCard`, buttons, `InviteCodeDisplay` text) need larger minimum size and a visible focus state, per Épico 2 conventions.
- **Share/clipboard is phone/tablet-only:** `CopyCodeButton` and `ShareCodeButton` have no TV equivalent in this slice (no share sheet, no useful clipboard destination) — `InviteCodeShare` degrades to display-only on TV rather than porting these controls 1:1.
- **On-screen keyboard cost (TV):** applies to `HouseholdNameInput` and `InviteCodeInput` on the (currently not implemented) TV onboarding screens — noted for when/if TV onboarding is revisited, same caveat as `TaskTitleInput` in Épico 2.
- **Copy keys:** all keys above follow `screen_name.element_or_state` snake_case, namespaced per screen (`sign_in.*`, `household_choice.*`, `household_create.*`, `household_join.*`, `household_members.*`, `invite_code_share.*`), consistent with the locked i18n convention.
