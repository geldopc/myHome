import { z } from "zod";

// Published by core's overdue cron when a PENDING/DOING task's dueAt has
// passed. Consumed by notification (Épico 10+) to alert the household.
export const taskExpiredSchema = z.object({
  taskId: z.string(),
  householdId: z.string(),
  dueAt: z.string().datetime(),
});

export type TaskExpiredEvent = z.infer<typeof taskExpiredSchema>;

export const TASK_EXPIRED_SUBJECT = "task.expired";
