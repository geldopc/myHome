import { subscribeEvent, TASK_COMPLETED_SUBJECT, taskCompletedSchema } from "@myhome/events";
import type { FastifyBaseLogger } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

// Consumer NATS: task.completed -> crédito idempotente no ledger (Épico 6,
// P0). Idempotency comes from PointLedger's @@unique([reason,
// sourceEventId]) — a redelivered event for the same taskId hits the
// unique constraint on create and is treated as an already-processed
// no-op rather than double-crediting the member.
export async function startTaskCompletedConsumer(
  natsUrl: string,
  logger: FastifyBaseLogger,
): Promise<void> {
  await subscribeEvent(
    natsUrl,
    TASK_COMPLETED_SUBJECT,
    taskCompletedSchema,
    async (event) => {
      try {
        await prisma.pointLedger.create({
          data: {
            householdId: event.householdId,
            memberId: event.completedByMemberId,
            points: event.pointValue,
            reason: "TASK_COMPLETED",
            sourceEventId: event.taskId,
          },
        });
        logger.info({ taskId: event.taskId }, "Credited task.completed to ledger");
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === UNIQUE_CONSTRAINT_VIOLATION
        ) {
          logger.info({ taskId: event.taskId }, "task.completed already processed, skipping");
          return;
        }
        throw error;
      }
    },
    (error) => logger.error({ error }, "Failed to process task.completed event"),
  );
}
