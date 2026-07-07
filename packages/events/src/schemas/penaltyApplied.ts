import { z } from "zod";

// Published by gamification's points.applyManual (Épico 6, P1) — an ADMIN
// manually docking a member's points with a mandatory justification note.
export const penaltyAppliedSchema = z.object({
  entryId: z.string(),
  householdId: z.string(),
  memberId: z.string(),
  points: z.number().int().negative(),
  note: z.string().min(1),
  appliedByMemberId: z.string(),
});

export type PenaltyAppliedEvent = z.infer<typeof penaltyAppliedSchema>;

export const PENALTY_APPLIED_SUBJECT = "penalty.applied";
