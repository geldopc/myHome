import { callService, gamificationEnvSchema, loadEnv } from "@myhome/config";

const env = loadEnv(gamificationEnvSchema);

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";
type Member = { id: string; householdId: string; userId: string; role: MemberRole };

// gamification has no local copy of household/member data (separate
// Postgres database) — role checks call core's GET
// /households/:householdId/members and look up the acting user there,
// since core is the sole owner of that domain data.
export async function requireAdminRole(householdId: string, actingUserId: string): Promise<Member> {
  const result = await callService<{ members: Member[] }>(
    env.CORE_SERVICE_URL,
    `/households/${householdId}/members`,
    env.INTERNAL_SERVICE_SECRET,
  );

  const member = result.data.members.find((m) => m.userId === actingUserId);
  if (!member || member.role !== "ADMIN") {
    throw new ForbiddenError(`User ${actingUserId} is not an ADMIN of household ${householdId}`);
  }
  return member;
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
