import { callService, gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

type PointLedgerEntry = {
  id: string;
  householdId: string;
  memberId: string;
  points: number;
  reason: "TASK_COMPLETED" | "TASK_EXPIRED_PENALTY" | "MANUAL_ADJUSTMENT";
  sourceEventId: string;
  note: string | null;
  createdAt: string;
};

export const pointsRouter = router({
  // points.applyManual (Épico 6, P1) — gamification enforces ADMIN-only and
  // the mandatory note; publishes penalty.applied itself.
  applyManual: protectedProcedure
    .input(
      z.object({
        householdId: z.string(),
        memberId: z.string(),
        points: z.number().int().positive(),
        note: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ entry: PointLedgerEntry }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/points/apply-manual`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: {
            memberId: input.memberId,
            points: input.points,
            note: input.note,
            actingUserId: ctx.user.id,
          },
        },
      );
      return result.data.entry;
    }),
});
