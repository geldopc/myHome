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

  // points.leaderboard(month) (Épico 6, P1).
  leaderboard: protectedProcedure
    .input(z.object({ householdId: z.string(), month: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{
        month: string;
        leaderboard: Array<{ memberId: string; totalPoints: number }>;
      }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/points/leaderboard?month=${encodeURIComponent(input.month)}`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data;
    }),

  // points.history(memberId) (Épico 6, P1).
  history: protectedProcedure
    .input(z.object({ householdId: z.string(), memberId: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{ entries: PointLedgerEntry[] }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/points/history/${input.memberId}`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data.entries;
    }),

  // Meta coletiva do time: % de conclusão semanal da casa (Épico 6, P1).
  weeklyGoal: protectedProcedure
    .input(z.object({ householdId: z.string(), weekStart: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{
        weekStart: string;
        totalTasks: number;
        completedTasks: number;
        percentComplete: number;
      }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/weekly-goal?weekStart=${encodeURIComponent(input.weekStart)}`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data;
    }),
});
