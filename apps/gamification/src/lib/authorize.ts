import { callService, gamificationEnvSchema, loadEnv } from "@myhome/config";

const env = loadEnv(gamificationEnvSchema);

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";
export type Member = { id: string; householdId: string; userId: string; role: MemberRole };

// gamification has no local copy of household/member data (separate
// Postgres database) — role checks call core's GET
// /households/:householdId/members, since core is the sole owner of that
// domain data.
export async function fetchHouseholdMembers(householdId: string): Promise<Member[]> {
  const result = await callService<{ members: Member[] }>(
    env.CORE_SERVICE_URL,
    `/households/${householdId}/members`,
    env.INTERNAL_SERVICE_SECRET,
  );
  return result.data.members;
}

// Pure lookup, split out from requireHouseholdRole so the branching logic
// (which role is allowed to do what) is unit-testable without a network
// call — see tests/authorize.test.ts ("Regras de permissão testadas").
export function resolveActingMember(members: Member[], actingUserId: string): Member | undefined {
  return members.find((m) => m.userId === actingUserId);
}

export async function requireHouseholdRole(
  householdId: string,
  actingUserId: string,
  allowedRoles: MemberRole[],
): Promise<Member> {
  const members = await fetchHouseholdMembers(householdId);
  const member = resolveActingMember(members, actingUserId);
  if (!member || !allowedRoles.includes(member.role)) {
    throw new ForbiddenError(
      `User ${actingUserId} does not have one of [${allowedRoles.join(", ")}] in household ${householdId}`,
    );
  }
  return member;
}

export async function requireAdminRole(householdId: string, actingUserId: string): Promise<Member> {
  return requireHouseholdRole(householdId, actingUserId, ["ADMIN"]);
}

export function handleForbidden(
  error: unknown,
  reply: { status: (code: number) => { send: (body: unknown) => unknown } },
): unknown {
  if (error instanceof ForbiddenError) {
    return reply.status(403).send({ error: error.message });
  }
  throw error;
}
