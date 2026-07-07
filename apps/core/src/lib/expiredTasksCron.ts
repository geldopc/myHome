import { coreEnvSchema, loadEnv } from "@myhome/config";
import { publishEvent, TASK_EXPIRED_SUBJECT, taskExpiredSchema } from "@myhome/events";
import type { FastifyBaseLogger } from "fastify";
import { prisma } from "./prisma.js";

const env = loadEnv(coreEnvSchema);

const CHECK_INTERVAL_MS = 5 * 60 * 1000;

// Cron 5min: tarefas vencidas -> EXPIRED + evento task.expired (Épico 4, P1).
// Only PENDING/DOING tasks with a past dueAt are affected; DONE/EXPIRED are
// terminal and untouched (mirrors ALLOWED_TRANSITIONS in routes/tasks.ts).
async function expireOverdueTasks(logger: FastifyBaseLogger): Promise<void> {
  const overdueTasks = await prisma.task.findMany({
    where: { status: { in: ["PENDING", "DOING"] }, dueAt: { lte: new Date() } },
  });

  for (const task of overdueTasks) {
    const updated = await prisma.task.update({
      where: { id: task.id },
      data: { status: "EXPIRED" },
    });

    await publishEvent(env.NATS_URL, TASK_EXPIRED_SUBJECT, taskExpiredSchema, {
      taskId: updated.id,
      householdId: updated.householdId,
      assigneeMemberId: updated.assigneeMemberId,
      pointValue: updated.pointValue,
      dueAt: (updated.dueAt ?? new Date()).toISOString(),
    });
  }

  if (overdueTasks.length > 0) {
    logger.info({ count: overdueTasks.length }, "Expired overdue tasks");
  }
}

export function startExpiredTasksCron(logger: FastifyBaseLogger): void {
  void expireOverdueTasks(logger);
  setInterval(() => {
    void expireOverdueTasks(logger);
  }, CHECK_INTERVAL_MS);
}
