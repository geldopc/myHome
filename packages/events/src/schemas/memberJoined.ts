import { z } from "zod";

// Published by core when a user joins a household via invite code.
// Consumed by: nothing yet (no downstream reactor this epic) — this
// establishes the event-contract pattern later epics extend, per
// docs/epics/epico-2-tarefas-pontos.md's goals.
export const memberJoinedSchema = z.object({
  householdId: z.string(),
  memberId: z.string(),
  userId: z.string(),
  role: z.enum(["ADMIN", "MEMBER", "TREASURER", "VIEWER"]),
  joinedAt: z.string().datetime(),
});

export type MemberJoinedEvent = z.infer<typeof memberJoinedSchema>;

export const MEMBER_JOINED_SUBJECT = "member.joined";
