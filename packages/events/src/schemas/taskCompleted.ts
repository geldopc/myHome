import { z } from "zod";

// Published by core when a task's status transitions to DONE. Consumed by
// gamification (Épico 6) to credit the completing member's points ledger —
// idempotent by taskId there, per ADR-004.
export const taskCompletedSchema = z.object({
  taskId: z.string(),
  householdId: z.string(),
  completedByMemberId: z.string(),
  pointValue: z.number().int(),
  finishedAt: z.string().datetime(),
});

export type TaskCompletedEvent = z.infer<typeof taskCompletedSchema>;

export const TASK_COMPLETED_SUBJECT = "task.completed";
