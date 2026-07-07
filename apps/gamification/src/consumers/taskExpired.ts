import { subscribeEvent, TASK_EXPIRED_SUBJECT, taskExpiredSchema } from "@myhome/events";
import type { FastifyBaseLogger } from "fastify";
import { debitTaskExpired } from "../lib/ledger.js";

// Consumer: task.expired -> débito de penaltyPoints (Épico 6, P1).
export async function startTaskExpiredConsumer(
  natsUrl: string,
  logger: FastifyBaseLogger,
): Promise<void> {
  await subscribeEvent(
    natsUrl,
    TASK_EXPIRED_SUBJECT,
    taskExpiredSchema,
    async (event) => {
      const { debited } = await debitTaskExpired(event);
      if (debited) {
        logger.info({ taskId: event.taskId }, "Debited task.expired penalty from ledger");
      } else if (!event.assigneeMemberId) {
        logger.info({ taskId: event.taskId }, "task.expired has no assignee, skipping penalty");
      } else {
        logger.info({ taskId: event.taskId }, "task.expired already processed, skipping");
      }
    },
    (error) => logger.error({ error }, "Failed to process task.expired event"),
  );
}
