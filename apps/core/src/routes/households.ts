import { randomBytes } from "node:crypto";
import { coreEnvSchema, loadEnv } from "@myhome/config";
import { MEMBER_JOINED_SUBJECT, memberJoinedSchema, publishEvent } from "@myhome/events";
import type { FastifyInstance } from "fastify";
import { handleForbidden, requireRole } from "../lib/authorize.js";
import { prisma } from "../lib/prisma.js";

const env = loadEnv(coreEnvSchema);

function generateInviteCode(): string {
  // 6 chars, uppercase alphanumeric, no ambiguous 0/O/1/I — good enough for
  // an MVP invite code; collisions retried at the DB unique-constraint level.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (const byte of bytes) {
    code += alphabet[byte % alphabet.length];
  }
  return code;
}

type CreateHouseholdBody = { name: string; userId: string };
type JoinHouseholdBody = { inviteCode: string; userId: string };
type RotateInviteCodeBody = { actingUserId: string };
type UpdateMemberRoleBody = {
  role: "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";
  actingUserId: string;
};

export async function householdsRoutes(app: FastifyInstance): Promise<void> {
  // household.create + papel ADMIN automático ao criador (Épico 3, P0).
  app.post<{ Body: CreateHouseholdBody }>("/households", async (request, reply) => {
    const { name, userId } = request.body;

    if (!name || name.trim().length === 0 || name.length > 60) {
      return reply.status(400).send({ error: "name must be 1-60 characters" });
    }
    if (!userId) {
      return reply.status(400).send({ error: "userId is required" });
    }

    const household = await prisma.household.create({
      data: {
        name: name.trim(),
        inviteCode: generateInviteCode(),
        members: { create: { userId, role: "ADMIN" } },
      },
      include: { members: true },
    });

    return reply.status(201).send({ household });
  });

  // inviteCode: joinByCode (Épico 3, P1). Publishes member.joined.
  app.post<{ Body: JoinHouseholdBody }>("/households/join", async (request, reply) => {
    const { inviteCode, userId } = request.body;

    if (!inviteCode || !userId) {
      return reply.status(400).send({ error: "inviteCode and userId are required" });
    }

    const household = await prisma.household.findUnique({ where: { inviteCode } });
    if (!household) {
      return reply.status(404).send({ error: "Invalid invite code" });
    }

    const existing = await prisma.member.findFirst({
      where: { householdId: household.id, userId },
    });
    if (existing) {
      return reply.status(409).send({ error: "User is already a member of this household" });
    }

    const member = await prisma.member.create({
      data: { householdId: household.id, userId, role: "MEMBER" },
    });

    await publishEvent(env.NATS_URL, MEMBER_JOINED_SUBJECT, memberJoinedSchema, {
      householdId: member.householdId,
      memberId: member.id,
      userId: member.userId,
      role: member.role,
      joinedAt: member.joinedAt.toISOString(),
    });

    return reply.status(201).send({ household, member });
  });

  // household.get (Épico 8, P1) — name + inviteCode for the Casa/Perfil
  // screen. No role check: any member of the household (or, for now, any
  // caller — there's no session to check membership against yet) can read
  // basic household info.
  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId",
    async (request, reply) => {
      const household = await prisma.household.findUnique({
        where: { id: request.params.householdId },
      });

      if (!household) {
        return reply.status(404).send({ error: "Household not found" });
      }

      return reply.send({ household });
    },
  );

  // inviteCode: rotateInviteCode (Épico 3, P1) — ADMIN only.
  app.post<{ Params: { householdId: string }; Body: RotateInviteCodeBody }>(
    "/households/:householdId/rotate-invite-code",
    async (request, reply) => {
      const { householdId } = request.params;
      const { actingUserId } = request.body;

      try {
        await requireRole(householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const household = await prisma.household.update({
        where: { id: householdId },
        data: { inviteCode: generateInviteCode() },
      });

      return reply.send({ household });
    },
  );

  // household.members (Épico 3, P1).
  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId/members",
    async (request, reply) => {
      const members = await prisma.member.findMany({
        where: { householdId: request.params.householdId },
        orderBy: { joinedAt: "asc" },
      });
      return reply.send({ members });
    },
  );

  // household.members: updateRole (Épico 3, P1) — ADMIN only.
  app.patch<{ Params: { householdId: string; memberId: string }; Body: UpdateMemberRoleBody }>(
    "/households/:householdId/members/:memberId",
    async (request, reply) => {
      const { householdId, memberId } = request.params;
      const { role, actingUserId } = request.body;

      try {
        await requireRole(householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const member = await prisma.member.update({
        where: { id: memberId },
        data: { role },
      });

      return reply.send({ member });
    },
  );
}
