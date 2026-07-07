import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const GAMIFICATION_DIR = path.dirname(fileURLToPath(import.meta.url));

let postgresContainer: StartedPostgreSqlContainer;
let creditTaskCompleted: typeof import("../src/lib/ledger.js").creditTaskCompleted;
let debitTaskExpired: typeof import("../src/lib/ledger.js").debitTaskExpired;
let getMemberBalance: typeof import("../src/lib/ledger.js").getMemberBalance;
let prisma: typeof import("../src/lib/prisma.js").prisma;

// Unit tests: saldo, idempotência (evento duplicado) (Épico 6, P0). Real
// Postgres via Testcontainers so the @@unique([reason, sourceEventId])
// constraint that idempotency actually depends on is exercised for real,
// not assumed. "Fechamento de mês" is tested separately in
// monthEndCron.test.ts, once that feature existed to test.
beforeAll(async () => {
  postgresContainer = await new PostgreSqlContainer("postgres:16-alpine").start();

  process.env.GAMIFICATION_DATABASE_URL = postgresContainer.getConnectionUri();
  process.env.GAMIFICATION_PORT = "4099";
  process.env.NATS_URL = "nats://localhost:4222";
  process.env.INTERNAL_SERVICE_SECRET = "test-internal-secret-for-integration-tests";
  process.env.CORE_SERVICE_URL = "http://localhost:4001";

  execSync("npx prisma db push --accept-data-loss", {
    cwd: GAMIFICATION_DIR,
    env: process.env,
    stdio: "inherit",
  });

  const ledger = await import("../src/lib/ledger.js");
  creditTaskCompleted = ledger.creditTaskCompleted;
  debitTaskExpired = ledger.debitTaskExpired;
  getMemberBalance = ledger.getMemberBalance;
  prisma = (await import("../src/lib/prisma.js")).prisma;
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await postgresContainer?.stop();
});

describe("creditTaskCompleted", () => {
  it("credits a new task.completed event", async () => {
    const result = await creditTaskCompleted({
      taskId: "task-1",
      householdId: "house-1",
      completedByMemberId: "member-1",
      pointValue: 10,
    });

    expect(result.credited).toBe(true);
    expect(await getMemberBalance("member-1")).toBe(10);
  });

  it("is idempotent for a duplicate (redelivered) event", async () => {
    const event = {
      taskId: "task-2",
      householdId: "house-1",
      completedByMemberId: "member-2",
      pointValue: 15,
    };

    const first = await creditTaskCompleted(event);
    const second = await creditTaskCompleted(event);

    expect(first.credited).toBe(true);
    expect(second.credited).toBe(false);
    expect(await getMemberBalance("member-2")).toBe(15);
  });
});

describe("debitTaskExpired", () => {
  it("debits the assignee's balance by the task's pointValue", async () => {
    const result = await debitTaskExpired({
      taskId: "task-4",
      householdId: "house-3",
      assigneeMemberId: "member-4",
      pointValue: 12,
    });

    expect(result.debited).toBe(true);
    expect(await getMemberBalance("member-4")).toBe(-12);
  });

  it("is idempotent for a duplicate (redelivered) event", async () => {
    const event = {
      taskId: "task-5",
      householdId: "house-3",
      assigneeMemberId: "member-5",
      pointValue: 8,
    };

    const first = await debitTaskExpired(event);
    const second = await debitTaskExpired(event);

    expect(first.debited).toBe(true);
    expect(second.debited).toBe(false);
    expect(await getMemberBalance("member-5")).toBe(-8);
  });

  it("is a no-op when the task has no assignee", async () => {
    const result = await debitTaskExpired({
      taskId: "task-6",
      householdId: "house-3",
      assigneeMemberId: null,
      pointValue: 10,
    });

    expect(result.debited).toBe(false);
  });
});

describe("getMemberBalance", () => {
  it("sums credits and debits across the whole ledger", async () => {
    await creditTaskCompleted({
      taskId: "task-3",
      householdId: "house-2",
      completedByMemberId: "member-3",
      pointValue: 20,
    });
    // Simulates a future penalty/manual-adjustment debit — no dedicated
    // helper for those exists yet (separate P1 backlog items), so this
    // writes directly through Prisma to prove getMemberBalance aggregates
    // every reason, not just TASK_COMPLETED.
    await prisma.pointLedger.create({
      data: {
        householdId: "house-2",
        memberId: "member-3",
        points: -5,
        reason: "MANUAL_ADJUSTMENT",
        sourceEventId: "manual-1",
        note: "penalidade de teste",
      },
    });

    expect(await getMemberBalance("member-3")).toBe(15);
  });

  it("returns 0 for a member with no ledger entries", async () => {
    expect(await getMemberBalance("member-with-no-entries")).toBe(0);
  });
});
