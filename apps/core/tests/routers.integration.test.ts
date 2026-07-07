import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  INTERNAL_SIGNATURE_HEADER,
  INTERNAL_TIMESTAMP_HEADER,
  signInternalRequest,
} from "@myhome/config";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { FastifyInstance } from "fastify";
import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const CORE_DIR = path.dirname(fileURLToPath(import.meta.url));
const INTERNAL_SECRET = "test-internal-secret-for-integration-tests";
const NATS_CLIENT_PORT = 4222;

let postgresContainer: StartedPostgreSqlContainer;
let natsContainer: StartedTestContainer;
let app: FastifyInstance;

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

async function request(method: HttpMethod, url: string, body?: unknown) {
  const bodyStr = body === undefined ? "" : JSON.stringify(body);
  const timestamp = Date.now().toString();
  const signature = signInternalRequest(INTERNAL_SECRET, {
    timestamp,
    method,
    path: url,
    body: bodyStr,
  });

  const response = await app.inject({
    method,
    url,
    payload: bodyStr === "" ? undefined : bodyStr,
    headers: {
      ...(bodyStr === "" ? {} : { "content-type": "application/json" }),
      [INTERNAL_SIGNATURE_HEADER]: signature,
      [INTERNAL_TIMESTAMP_HEADER]: timestamp,
    },
  });

  return {
    status: response.statusCode,
    body: response.payload.length > 0 ? response.json() : undefined,
  };
}

// Testes de integração dos routers (Épico 4, P1) — real Postgres + NATS via
// Testcontainers, not mocks, so a schema drift or a signed-header regression
// actually fails the suite. Prisma env vars must be set (and lib/prisma.ts
// dynamically imported) only after the containers are up, since loadEnv
// reads process.env at module-load time.
beforeAll(async () => {
  postgresContainer = await new PostgreSqlContainer("postgres:16-alpine").start();
  // Plain GenericContainer (no auth) rather than @testcontainers/nats'
  // NatsContainer: that wrapper always sets a default user/pass, and
  // nats.js's servers-string parser mis-handles embedded credentials
  // (wraps the whole "user:pass@host:port" in brackets as if it were an
  // IPv6 literal, then fails with ERR_INVALID_URL).
  natsContainer = await new GenericContainer("nats:2-alpine")
    .withExposedPorts(NATS_CLIENT_PORT)
    .withWaitStrategy(Wait.forLogMessage(/.*Server is ready.*/))
    .start();

  process.env.CORE_DATABASE_URL = postgresContainer.getConnectionUri();
  process.env.NATS_URL = `${natsContainer.getHost()}:${natsContainer.getMappedPort(NATS_CLIENT_PORT)}`;
  // Never actually listened on in tests (app.inject() is used instead) —
  // just needs to satisfy coreEnvSchema's port range.
  process.env.CORE_PORT = "4099";
  process.env.INTERNAL_SERVICE_SECRET = INTERNAL_SECRET;

  execSync("npx prisma db push --accept-data-loss", {
    cwd: CORE_DIR,
    env: process.env,
    stdio: "inherit",
  });
  execSync("npx tsx prisma/seed.ts", {
    cwd: CORE_DIR,
    env: process.env,
    stdio: "inherit",
  });

  const { buildApp } = await import("../src/app.js");
  app = await buildApp();
  await app.ready();
}, 120_000);

afterAll(async () => {
  await app?.close();
  await postgresContainer?.stop();
  await natsContainer?.stop();
});

describe("households router", () => {
  it("creates a household with the creator as ADMIN", async () => {
    const res = await request("POST", "/households", {
      name: "Casa dos Testes",
      userId: "user-admin-1",
    });

    expect(res.status).toBe(201);
    expect(res.body.household.name).toBe("Casa dos Testes");
    expect(res.body.household.members).toHaveLength(1);
    expect(res.body.household.members[0].role).toBe("ADMIN");
  });

  it("lets a second user join via invite code as MEMBER", async () => {
    const created = await request("POST", "/households", {
      name: "Casa Join",
      userId: "user-admin-2",
    });
    const inviteCode = created.body.household.inviteCode;

    const joined = await request("POST", "/households/join", {
      inviteCode,
      userId: "user-member-2",
    });

    expect(joined.status).toBe(201);
    expect(joined.body.member.role).toBe("MEMBER");
  });

  it("rejects an invalid invite code", async () => {
    const res = await request("POST", "/households/join", {
      inviteCode: "NOPE00",
      userId: "user-x",
    });
    expect(res.status).toBe(404);
  });

  it("only lets ADMIN rotate the invite code", async () => {
    const created = await request("POST", "/households", {
      name: "Casa Rotate",
      userId: "user-admin-3",
    });
    const householdId = created.body.household.id;
    const joined = await request("POST", "/households/join", {
      inviteCode: created.body.household.inviteCode,
      userId: "user-member-3",
    });
    expect(joined.status).toBe(201);

    const asMember = await request("POST", `/households/${householdId}/rotate-invite-code`, {
      actingUserId: "user-member-3",
    });
    expect(asMember.status).toBe(403);

    const asAdmin = await request("POST", `/households/${householdId}/rotate-invite-code`, {
      actingUserId: "user-admin-3",
    });
    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.household.inviteCode).not.toBe(created.body.household.inviteCode);
  });
});

describe("taskTemplates router", () => {
  it("lists only global templates for a fresh household", async () => {
    const created = await request("POST", "/households", {
      name: "Casa Templates",
      userId: "user-admin-templates",
    });
    const householdId = created.body.household.id;

    const list = await request("GET", `/households/${householdId}/task-templates`);
    expect(list.status).toBe(200);
    for (const template of list.body.taskTemplates) {
      expect(template.householdId).toBeNull();
    }
  });

  it("enforces ADMIN-only create/update/delete and protects global templates", async () => {
    const created = await request("POST", "/households", {
      name: "Casa Templates 2",
      userId: "user-admin-templates-2",
    });
    const householdId = created.body.household.id;
    await request("POST", "/households/join", {
      inviteCode: created.body.household.inviteCode,
      userId: "user-member-templates-2",
    });

    const createAsMember = await request("POST", `/households/${householdId}/task-templates`, {
      name: "Lavar o carro",
      defaultPoints: 20,
      actingUserId: "user-member-templates-2",
    });
    expect(createAsMember.status).toBe(403);

    const createAsAdmin = await request("POST", `/households/${householdId}/task-templates`, {
      name: "Lavar o carro",
      defaultPoints: 20,
      actingUserId: "user-admin-templates-2",
    });
    expect(createAsAdmin.status).toBe(201);
    const templateId = createAsAdmin.body.taskTemplate.id;

    const list = await request("GET", `/households/${householdId}/task-templates`);
    const globalTemplate = list.body.taskTemplates.find(
      (t: { householdId: string | null }) => t.householdId === null,
    );

    const updateGlobal = await request("PATCH", `/task-templates/${globalTemplate.id}`, {
      defaultPoints: 999,
      actingUserId: "user-admin-templates-2",
    });
    expect(updateGlobal.status).toBe(403);

    const deleteAsMember = await request(
      "DELETE",
      `/task-templates/${templateId}?actingUserId=user-member-templates-2`,
    );
    expect(deleteAsMember.status).toBe(403);

    const deleteAsAdmin = await request(
      "DELETE",
      `/task-templates/${templateId}?actingUserId=user-admin-templates-2`,
    );
    expect(deleteAsAdmin.status).toBe(204);
  });
});

describe("tasks router — setStatus state machine", () => {
  it("only allows PENDING -> DOING -> DONE and rejects other users", async () => {
    const created = await request("POST", "/households", {
      name: "Casa Tasks",
      userId: "user-admin-tasks",
    });
    const householdId = created.body.household.id;
    const assigneeUserId = "user-admin-tasks";
    const assigneeMemberId = created.body.household.members[0].id;

    // Seed the task directly via Prisma, mirroring the pattern already used
    // manually for this router — task creation itself is Épico 5 scope, not
    // part of this test.
    const { prisma } = await import("../src/lib/prisma.js");
    const task = await prisma.task.create({
      data: {
        householdId,
        title: "Tarefa de teste",
        pointValue: 10,
        assigneeMemberId,
      },
    });

    const invalidSkip = await request("PATCH", `/tasks/${task.id}/status`, {
      status: "DONE",
      actingUserId: assigneeUserId,
    });
    expect(invalidSkip.status).toBe(400);

    const wrongUser = await request("PATCH", `/tasks/${task.id}/status`, {
      status: "DOING",
      actingUserId: "someone-else",
    });
    expect(wrongUser.status).toBe(403);

    const toDoing = await request("PATCH", `/tasks/${task.id}/status`, {
      status: "DOING",
      actingUserId: assigneeUserId,
    });
    expect(toDoing.status).toBe(200);
    expect(toDoing.body.task.startedAt).not.toBeNull();

    const toDone = await request("PATCH", `/tasks/${task.id}/status`, {
      status: "DONE",
      actingUserId: assigneeUserId,
    });
    expect(toDone.status).toBe(200);
    expect(toDone.body.task.finishedAt).not.toBeNull();

    const terminal = await request("PATCH", `/tasks/${task.id}/status`, {
      status: "DOING",
      actingUserId: assigneeUserId,
    });
    expect(terminal.status).toBe(400);
  });
});
