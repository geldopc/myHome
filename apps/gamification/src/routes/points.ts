import { randomUUID } from "node:crypto";
import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import { PENALTY_APPLIED_SUBJECT, penaltyAppliedSchema, publishEvent } from "@myhome/events";
import type { FastifyInstance } from "fastify";
import { handleForbidden, requireAdminRole } from "../lib/authorize.js";
import { prisma } from "../lib/prisma.js";

const env = loadEnv(gamificationEnvSchema);

type ApplyManualBody = {
  memberId: string;
  points: number;
  note: string;
  actingUserId: string;
};

function isValidPenaltyPoints(points: number): boolean {
  return Number.isInteger(points) && points > 0;
}

// points.applyManual (Épico 6, P1) — ADMIN-only manual penalty with a
// mandatory justification note. `points` is the penalty magnitude (a
// positive integer); the ledger entry stores it negative, same sign
// convention as the task.expired penalty. sourceEventId is a fresh id per
// call since a manual action isn't something a NATS redelivery could
// duplicate — there's nothing to dedupe against.
export async function pointsRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { householdId: string }; Body: ApplyManualBody }>(
    "/households/:householdId/points/apply-manual",
    async (request, reply) => {
      const { householdId } = request.params;
      const { memberId, points, note, actingUserId } = request.body;

      let admin: { id: string };
      try {
        admin = await requireAdminRole(householdId, actingUserId);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      if (!note || note.trim().length === 0) {
        return reply.status(400).send({ error: "note is required" });
      }
      if (!isValidPenaltyPoints(points)) {
        return reply.status(400).send({ error: "points must be a positive integer" });
      }

      const entry = await prisma.pointLedger.create({
        data: {
          householdId,
          memberId,
          points: -points,
          reason: "MANUAL_ADJUSTMENT",
          sourceEventId: randomUUID(),
          note: note.trim(),
        },
      });

      await publishEvent(env.NATS_URL, PENALTY_APPLIED_SUBJECT, penaltyAppliedSchema, {
        entryId: entry.id,
        householdId,
        memberId,
        points: entry.points,
        note: entry.note ?? "",
        appliedByMemberId: admin.id,
      });

      return reply.status(201).send({ entry });
    },
  );
}
