# myHome

Gamified household task management app. Monorepo built with Turborepo + npm workspaces.

Setup instructions (Neon databases, environment variables, Docker Compose) are added progressively as Épico 1 — Fundação tasks complete.

## Database setup (Neon)

Production and staging use [Neon](https://neon.tech) serverless Postgres (per ADR-006). Local development does **not** require Neon — `docker compose up` starts local Postgres containers with the same three database names, so you only need this section for staging/prod or if you prefer a cloud database in dev.

**Topology: one Neon project, three databases.** Rather than creating three separate Neon projects, this project uses a single Neon project containing three databases (`myhome_auth`, `myhome_core`, `myhome_gamification`). Neon's free tier allows multiple databases per project, so this keeps credential/dashboard management simpler while still giving each service its own logically isolated database — matching the same three database names already used by `docker-compose.yml` for local dev.

Steps:

1. Sign up or log in at [neon.tech](https://neon.tech) and create a new project (e.g. named `myhome`).
2. Inside that project, create three databases: `myhome_auth`, `myhome_core`, and `myhome_gamification`. You can do this from the Neon console (**Databases** tab → **New Database**) or by running `CREATE DATABASE myhome_auth;` (and so on) against the default database using the SQL editor.
3. For each database, open **Connect** in the Neon dashboard, select the database from the dropdown, and copy its connection string. Neon offers both a pooled and a direct connection string — the pooled one is recommended for serverless-friendly connection reuse, but a direct connection also works fine for these long-running Fastify services.
4. Paste each connection string into the matching env var in your `.env` (copy `.env.example` to `.env` first):
   - `myhome_auth` → `GATEWAY_DATABASE_URL`
   - `myhome_core` → `CORE_DATABASE_URL`
   - `myhome_gamification` → `GAMIFICATION_DATABASE_URL`
5. Fill in the remaining env vars (`NATS_URL`, `BETTER_AUTH_SECRET`, Google/Apple OAuth credentials) as described in `.env.example`.
