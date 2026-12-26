# myHome

A household chores app where finishing a task earns points. Families split the week's chores, follow a monthly ranking and save for a shared prize.

**Status: in progress.** The backend and the main screens work together. See [what's missing](#status).

| Today | Week | Ranking | Cash box |
| --- | --- | --- | --- |
| ![Today screen with the open tasks and buttons to start or finish them](docs/screenshots/today.png) | ![Week screen with tasks grouped by household member](docs/screenshots/week.png) | ![Ranking screen with the weekly goal and points per member](docs/screenshots/ranking.png) | ![Cash box screen with the balance, the monthly goal and contributions](docs/screenshots/cashbox.png) |

<sub>Web preview running against the real services, with sample data. The interface is in Brazilian Portuguese for now.</sub>

## What it does

- **Splits the week fairly.** Chores are assigned heaviest first, each one to whoever has the fewest points so far. An admin can adjust the draft before confirming.
- **Rewards finished tasks.** Tasks move from pending to doing to done. Finishing earns points, and missing a deadline costs the same amount.
- **Keeps a ranking.** Monthly leaderboard, history per member and a weekly goal for the whole house.
- **Tracks a shared cash box.** Members add contributions, the treasurer confirms them, and the month's winner gets the prize.
- **Has roles.** Admin, treasurer, member and viewer.

## Architecture

```mermaid
flowchart LR
  app["Mobile app<br/>React Native"] -->|tRPC| gateway["gateway<br/>auth + API"]
  gateway -->|signed HTTP| core["core<br/>households, tasks"]
  gateway -->|signed HTTP| gamification["gamification<br/>points, cash box"]
  gamification -->|signed HTTP| core
  core -->|events| nats(("NATS"))
  nats -->|task.completed<br/>task.expired| gamification
  gateway --- db1[("auth DB")]
  core --- db2[("core DB")]
  gamification --- db3[("gamification DB")]
```

What happens when someone finishes a task:

1. The app calls the gateway, which checks the session and forwards a signed request to `core`.
2. `core` checks the status change, saves it and publishes `task.completed`. The user doesn't wait for the points.
3. `gamification` receives the event and adds a line to the points ledger.

### Decisions worth a look

- **An event can't pay twice.** The ledger is append-only, with a unique key on reason and source event. If the same event arrives again, nothing changes. See [`ledger.ts`](apps/gamification/src/lib/ledger.ts).
- **One database per service.** Services never read each other's tables. They use events or signed requests.
- **Signed internal requests.** Calls between services carry an HMAC signature and a timestamp, so `core` and `gamification` reject anything that didn't come from inside. See [`internalAuth.ts`](packages/config/src/internalAuth.ts).
- **Event contracts are code.** Every event has a Zod schema, checked when it is published and again when it is received. See [`packages/events`](packages/events/src).

## Stack

| Part | Tools |
| --- | --- |
| Mobile | React Native, React Navigation, TanStack Query, tRPC client |
| Backend | Node.js, TypeScript, Fastify, tRPC, better-auth, Zod |
| Data and events | PostgreSQL, Prisma, NATS |
| Tests | Vitest, Testcontainers |
| Tooling | Turborepo, Biome, Docker Compose, GitHub Actions |

```
apps/
  mobile          React Native app, with a web preview
  gateway         single entry point: auth and tRPC API
  core            households, members, tasks, weekly split
  gamification    points ledger, ranking, cash box, awards
  notification    placeholder for push notifications
  tv              placeholder for a TV app
packages/
  ui              shared React Native components
  events          event schemas, publisher and subscriber
  config          environment validation, signed service calls
  api-types       tRPC types shared with the app
  locales         translations (pt-BR, en, es, fr)
```

## Run it locally

You need Node 22.11 or newer and Docker.

**1. Install and start the databases and NATS**

```bash
npm ci
docker compose up -d postgres-auth postgres-core postgres-gamification nats
cp .env.example .env
```

**2. Fill in `.env`**

```bash
GATEWAY_DATABASE_URL=postgres://postgres:postgres@localhost:5432/myhome_auth
CORE_DATABASE_URL=postgres://postgres:postgres@localhost:5433/myhome_core
GAMIFICATION_DATABASE_URL=postgres://postgres:postgres@localhost:5434/myhome_gamification
NATS_URL=nats://localhost:4222
```

Also set `BETTER_AUTH_SECRET` and `INTERNAL_SERVICE_SECRET` to any random text. The Google and Apple values can't be empty, but any text works until you need to sign in.

**3. Create the tables and start the services**

```bash
set -a; source .env; set +a

for app in gateway core gamification; do
  (cd apps/$app && npx prisma generate && npx prisma migrate deploy)
done
npm run prisma:seed --workspace=@myhome/core

npx turbo run dev --env-mode=loose
```

The gateway answers at <http://localhost:4000/healthz>.

**4. Start the app**

```bash
npm run start --workspace=@myhome/mobile     # Metro, then in another terminal:
npm run android --workspace=@myhome/mobile   # or: npm run ios
```

Signing in needs your own Google OAuth client IDs. [`googleAuthConfig.ts`](apps/mobile/src/lib/googleAuthConfig.ts) explains where they go.

For hosted databases, see [Neon setup](docs/setup/neon.md).

## Tests

```bash
npx turbo run test --filter=@myhome/core --filter=@myhome/gamification
```

29 tests cover the weekly split, the routes, the points ledger, cash box permissions and the month close. Most of them run against a real PostgreSQL in Docker, so Docker must be running.

## Status

**Working:** weekly split, task flow, points and penalties, ranking, cash box, monthly award.

**Next:**

- [ ] Create or join a household from the app (the API is ready, the app still uses a fixed household)
- [ ] Show member names instead of short IDs
- [ ] Translate the screens (the setup exists, most text is still fixed in Portuguese)
- [ ] Push notifications
- [ ] TV app
