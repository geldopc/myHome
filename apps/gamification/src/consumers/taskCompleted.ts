import { subscribeEvent, TASK_COMPLETED_SUBJECT, taskCompletedSchema } from "@myhome/events";
import type { FastifyBaseLogger } from "fastify";
import { creditTaskCompleted } from "../lib/ledger.js";

// Consumer NATS: task.completed -> crédito idempotente no ledger (Épico 6,
// P0). The actual credit + idempotency logic lives in lib/ledger.ts so it's
// unit-testable without NATS — this just wires it to the subscription.
export async function startTaskCompletedConsumer(
  natsUrl: string,
  logger: FastifyBaseLogger,
): Promise<void> {
  await subscribeEvent(
    natsUrl,
    TASK_COMPLETED_SUBJECT,
    taskCompletedSchema,
    async (event) => {
      const { credited } = await creditTaskCompleted(event);
      if (credited) {
        logger.info({ taskId: event.taskId }, "Credited task.completed to ledger");
      } else {
        logger.info({ taskId: event.taskId }, "task.completed already processed, skipping");
      }
    },
    (error) => logger.error({ error }, "Failed to process task.completed event"),
  );
}
