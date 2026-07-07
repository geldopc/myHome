import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { FastifyBaseLogger } from "fastify";
import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const GAMIFICATION_DIR = path.dirname(fileURLToPath(import.meta.url));
const NATS_CLIENT_PORT = 4222;
const MONTH = "2026-05";
const noopLogger = { info: () => {}, error: () => {} } as unknown as FastifyBaseLogger;

let postgresContainer: StartedPostgreSqlContainer;
let natsContainer: StartedTestContainer;
let closeMonth: typeof import("../src/lib/monthEndCron.js").closeMonth;
let prisma: typeof import("../src/lib/prisma.js").prisma;

// Cron fim do mês: apura vencedor, cria MonthlyAward, evento month.closed
// (Épico 6, P1). Real Postgres + NATS via Testcontainers since closeMonth
// both writes MonthlyAward and publishes — a mock would hide a broken
// publish call.
beforeAll(async () => {
  postgresContainer = await new PostgreSqlContainer("postgres:16-alpine").start();
  natsContainer = await new GenericContainer("nats:2-alpine")
    .withExposedPorts(NATS_CLIENT_PORT)
    .withWaitStrategy(Wait.forLogMessage(/.*Server is ready.*/))
    .start();

  process.env.GAMIFICATION_DATABASE_URL = postgresContainer.getConnectionUri();
  process.env.GAMIFICATION_PORT = "4099";
  process.env.NATS_URL = `${natsContainer.getHost()}:${natsContainer.getMappedPort(NATS_CLIENT_PORT)}`;
  process.env.INTERNAL_SERVICE_SECRET = "test-internal-secret-for-integration-tests";
  process.env.CORE_SERVICE_URL = "http://localhost:4001";

  execSync("npx prisma db push --accept-data-loss", {
    cwd: GAMIFICATION_DIR,
    env: process.env,
    stdio: "inherit",
  });

  closeMonth = (await import("../src/lib/monthEndCron.js")).closeMonth;
  prisma = (await import("../src/lib/prisma.js")).prisma;
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await postgresContainer?.stop();
  await natsContainer?.stop();
});

describe("closeMonth", () => {
  it("awards the member with the highest total for the month", async () => {
    await prisma.pointLedger.createMany({
      data: [
        {
          householdId: "house-a",
          memberId: "member-1",
          points: 30,
          reason: "TASK_COMPLETED",
          sourceEventId: "task-1",
          createdAt: new Date(`${MONTH}-05T00:00:00.000Z`),
        },
        {
          householdId: "house-a",
          memberId: "member-2",
          points: 50,
          reason: "TASK_COMPLETED",
          sourceEventId: "task-2",
          createdAt: new Date(`${MONTH}-10T00:00:00.000Z`),
        },
        {
          householdId: "house-a",
          memberId: "member-2",
          points: -5,
          reason: "MANUAL_ADJUSTMENT",
          sourceEventId: "manual-1",
          createdAt: new Date(`${MONTH}-12T00:00:00.000Z`),
        },
      ],
    });

    const result = await closeMonth(MONTH, noopLogger);
    expect(result.awarded).toBe(1);

    const award = await prisma.monthlyAward.findUniqueOrThrow({
      where: { householdId_month: { householdId: "house-a", month: MONTH } },
    });
    expect(award.winnerMemberId).toBe("member-2");
    expect(award.totalPoints).toBe(45);
  });

  it("is idempotent — a second call for the same month does not duplicate the award", async () => {
    const first = await closeMonth("2026-06", noopLogger);
    await prisma.pointLedger.create({
      data: {
        householdId: "house-b",
        memberId: "member-3",
        points: 10,
        reason: "TASK_COMPLETED",
        sourceEventId: "task-b1",
        createdAt: new Date("2026-06-15T00:00:00.000Z"),
      },
    });

    const second = await closeMonth("2026-06", noopLogger);
    const third = await closeMonth("2026-06", noopLogger);

    expect(first.awarded).toBe(0);
    expect(second.awarded).toBe(1);
    expect(third.awarded).toBe(0);

    const count = await prisma.monthlyAward.count({
      where: { householdId: "house-b", month: "2026-06" },
    });
    expect(count).toBe(1);
  });

  it("skips households with no ledger activity in the month", async () => {
    const result = await closeMonth("2099-01", noopLogger);
    expect(result.awarded).toBe(0);
  });
});
