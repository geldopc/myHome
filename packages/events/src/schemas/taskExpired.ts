import { z } from "zod";

// Published by core's overdue cron when a PENDING/DOING task's dueAt has
// passed. Consumed by notification (Épico 10+) to alert the household, and
// by gamification (Épico 6, P1) to debit penaltyPoints from the assignee.
// assigneeMemberId is nullable because Task.assigneeMemberId itself is
// nullable in the schema, even though tasks.assign always sets it today.
export const taskExpiredSchema = z.object({
  taskId: z.string(),
  householdId: z.string(),
  assigneeMemberId: z.string().nullable(),
  pointValue: z.number().int(),
  dueAt: z.string().datetime(),
});

export type TaskExpiredEvent = z.infer<typeof taskExpiredSchema>;

export const TASK_EXPIRED_SUBJECT = "task.expired";
