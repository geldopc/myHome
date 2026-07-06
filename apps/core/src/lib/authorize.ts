import { prisma } from "./prisma.js";

export type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

// "Papéis e permissões (ADMIN/MEMBER/TREASURER/VIEWER) no middleware" —
// implemented as an explicit per-route check rather than a single generic
// Fastify hook, since required roles differ by action (e.g. only ADMIN can
// change roles or rotate the invite code). Colocating the check with the
// domain logic in core (which owns the household/member data) is simpler
// and just as correct as a shared middleware for this data flow.
export async function requireRole(
  householdId: string,
  actingUserId: string,
  allowedRoles: MemberRole[],
): Promise<void> {
  const member = await prisma.member.findFirst({
    where: { householdId, userId: actingUserId },
  });

  if (!member || !allowedRoles.includes(member.role)) {
    throw new ForbiddenError(
      `User ${actingUserId} does not have one of [${allowedRoles.join(", ")}] in household ${householdId}`,
    );
  }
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
