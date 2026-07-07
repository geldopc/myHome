import { execSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  INTERNAL_SIGNATURE_HEADER,
  INTERNAL_TIMESTAMP_HEADER,
  signInternalRequest,
} from "@myhome/config";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const GAMIFICATION_DIR = path.dirname(fileURLToPath(import.meta.url));
const INTERNAL_SECRET = "test-internal-secret-for-integration-tests";
const HOUSEHOLD_ID = "house-perms";

const STUB_MEMBERS = [
  { id: "member-admin", householdId: HOUSEHOLD_ID, userId: "user-admin", role: "ADMIN" },
  { id: "member-regular", householdId: HOUSEHOLD_ID, userId: "user-member", role: "MEMBER" },
  {
    id: "member-treasurer",
    householdId: HOUSEHOLD_ID,
    userId: "user-treasurer",
    role: "TREASURER",
  },
  { id: "member-viewer", householdId: HOUSEHOLD_ID, userId: "user-viewer", role: "VIEWER" },
];

let postgresContainer: StartedPostgreSqlContainer;
let stubCoreServer: Server;
let stubCoreUrl: string;
let app: FastifyInstance;
let resolveActingMember: typeof import("../src/lib/authorize.js").resolveActingMember;

type HttpMethod = "GET" | "POST" | "PATCH";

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

// Regras de permissão testadas: MEMBER não confirma, VIEWER só lê (Épico
// 7, P1). A stub HTTP server stands in for core's GET
// /households/:id/members — real Postgres via Testcontainers for
// gamification's own data, but core's full stack isn't needed just to
// answer "who has what role".
beforeAll(async () => {
  postgresContainer = await new PostgreSqlContainer("postgres:16-alpine").start();

  stubCoreServer = createServer((_req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ members: STUB_MEMBERS }));
  });
  await new Promise<void>((resolve) => stubCoreServer.listen(0, "127.0.0.1", resolve));
  const address = stubCoreServer.address();
  const port = typeof address === "object" && address ? address.port : 0;
  stubCoreUrl = `http://127.0.0.1:${port}`;

  process.env.GAMIFICATION_DATABASE_URL = postgresContainer.getConnectionUri();
  process.env.GAMIFICATION_PORT = "4099";
  process.env.NATS_URL = "nats://localhost:4222";
  process.env.INTERNAL_SERVICE_SECRET = INTERNAL_SECRET;
  process.env.CORE_SERVICE_URL = stubCoreUrl;

  execSync("npx prisma db push --accept-data-loss", {
    cwd: GAMIFICATION_DIR,
    env: process.env,
    stdio: "inherit",
  });

  const { buildApp } = await import("../src/app.js");
  app = await buildApp();
  await app.ready();

  resolveActingMember = (await import("../src/lib/authorize.js")).resolveActingMember;
  const { prisma } = await import("../src/lib/prisma.js");
  await prisma.cashbox.create({
    data: { householdId: HOUSEHOLD_ID, treasurerId: "member-treasurer" },
  });
}, 120_000);

afterAll(async () => {
  await app?.close();
  await postgresContainer?.stop();
  await new Promise<void>((resolve) => stubCoreServer.close(() => resolve()));
});

describe("resolveActingMember (pure)", () => {
  it("finds the member matching the acting user", () => {
    const member = resolveActingMember(STUB_MEMBERS, "user-treasurer");
    expect(member?.id).toBe("member-treasurer");
  });

  it("returns undefined for an unknown user", () => {
    expect(resolveActingMember(STUB_MEMBERS, "someone-else")).toBeUndefined();
  });
});

describe("cashbox route permissions", () => {
  it("lets MEMBER and TREASURER addEntry, but not VIEWER", async () => {
    const asViewer = await request("POST", `/households/${HOUSEHOLD_ID}/cashbox/entries`, {
      amount: 500,
      actingUserId: "user-viewer",
    });
    expect(asViewer.status).toBe(403);

    const asMember = await request("POST", `/households/${HOUSEHOLD_ID}/cashbox/entries`, {
      amount: 500,
      actingUserId: "user-member",
    });
    expect(asMember.status).toBe(201);
    expect(asMember.body.entry.confirmed).toBe(false);
  });

  it("only lets TREASURER confirmEntry — not MEMBER, not ADMIN", async () => {
    const created = await request("POST", `/households/${HOUSEHOLD_ID}/cashbox/entries`, {
      amount: 1200,
      actingUserId: "user-member",
    });
    const entryId = created.body.entry.id;

    const asMember = await request(
      "PATCH",
      `/households/${HOUSEHOLD_ID}/cashbox/entries/${entryId}/confirm`,
      { actingUserId: "user-member" },
    );
    expect(asMember.status).toBe(403);

    const asAdmin = await request(
      "PATCH",
      `/households/${HOUSEHOLD_ID}/cashbox/entries/${entryId}/confirm`,
      { actingUserId: "user-admin" },
    );
    expect(asAdmin.status).toBe(403);

    const asTreasurer = await request(
      "PATCH",
      `/households/${HOUSEHOLD_ID}/cashbox/entries/${entryId}/confirm`,
      { actingUserId: "user-treasurer" },
    );
    expect(asTreasurer.status).toBe(200);
    expect(asTreasurer.body.entry.confirmed).toBe(true);
  });

  it("VIEWER can still read the cashbox (só lê)", async () => {
    const res = await request("GET", `/households/${HOUSEHOLD_ID}/cashbox`);
    expect(res.status).toBe(200);
    expect(res.body.cashbox.householdId).toBe(HOUSEHOLD_ID);
  });
});
