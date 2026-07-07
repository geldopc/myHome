import { z } from "zod";

// Published by gamification's month-end cron (Épico 6, P1) once a
// household's completed calendar month has been awarded.
export const monthClosedSchema = z.object({
  householdId: z.string(),
  month: z.string(),
  winnerMemberId: z.string(),
  totalPoints: z.number().int(),
});

export type MonthClosedEvent = z.infer<typeof monthClosedSchema>;

export const MONTH_CLOSED_SUBJECT = "month.closed";
