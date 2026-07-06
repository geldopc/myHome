import { randomBytes } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";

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

type CreateHouseholdBody = {
  name: string;
  userId: string;
};

export async function householdsRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: CreateHouseholdBody }>("/households", async (request, reply) => {
    const { name, userId } = request.body;

    if (!name || name.trim().length === 0 || name.length > 60) {
      return reply.status(400).send({ error: "name must be 1-60 characters" });
    }
    if (!userId) {
      return reply.status(400).send({ error: "userId is required" });
    }

    // household.create + papel ADMIN automático ao criador (Épico 3, P0).
    const household = await prisma.household.create({
      data: {
        name: name.trim(),
        inviteCode: generateInviteCode(),
        members: {
          create: { userId, role: "ADMIN" },
        },
      },
      include: { members: true },
    });

    return reply.status(201).send({ household });
  });
}
