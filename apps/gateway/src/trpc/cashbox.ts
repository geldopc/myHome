import { callService, gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

type Cashbox = {
  id: string;
  householdId: string;
  treasurerId: string;
  monthlyGoal: number | null;
  balance: number;
  createdAt: string;
  updatedAt: string;
};

type CashboxEntry = {
  id: string;
  cashboxId: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: number;
  note: string | null;
  createdByMemberId: string;
  confirmed: boolean;
  confirmedByMemberId: string | null;
  confirmedAt: string | null;
  createdAt: string;
};

type MonthlyAward = {
  id: string;
  householdId: string;
  month: string;
  winnerMemberId: string;
  totalPoints: number;
  paidAt: string | null;
  createdAt: string;
};

export const cashboxRouter = router({
  // cashbox.get + criação com treasurerId e monthlyGoal (Épico 7, P1).
  create: protectedProcedure
    .input(
      z.object({
        householdId: z.string(),
        treasurerId: z.string(),
        monthlyGoal: z.number().int().positive().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ cashbox: Cashbox }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/cashbox`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: {
            treasurerId: input.treasurerId,
            monthlyGoal: input.monthlyGoal,
            actingUserId: ctx.user.id,
          },
        },
      );
      return result.data.cashbox;
    }),

  get: protectedProcedure.input(z.object({ householdId: z.string() })).query(async ({ input }) => {
    const result = await callService<{ cashbox: Cashbox }>(
      env.GAMIFICATION_SERVICE_URL,
      `/households/${input.householdId}/cashbox`,
      env.INTERNAL_SERVICE_SECRET,
    );
    return result.data.cashbox;
  }),

  // addEntry (Épico 7, P1) — sempre DEPOSIT, pendente até confirmEntry.
  addEntry: protectedProcedure
    .input(
      z.object({
        householdId: z.string(),
        amount: z.number().int().positive(),
        note: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ entry: CashboxEntry }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/cashbox/entries`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: { amount: input.amount, note: input.note, actingUserId: ctx.user.id },
        },
      );
      return result.data.entry;
    }),

  // listEntries (Épico 8, P1).
  listEntries: protectedProcedure
    .input(z.object({ householdId: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{ entries: CashboxEntry[] }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/cashbox/entries`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data.entries;
    }),

  // confirmEntry (Épico 7, P1) — só TREASURER; core/gamification enforcem.
  confirmEntry: protectedProcedure
    .input(z.object({ householdId: z.string(), entryId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ entry: CashboxEntry }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/cashbox/entries/${input.entryId}/confirm`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "PATCH", body: { actingUserId: ctx.user.id } },
      );
      return result.data.entry;
    }),
});

export const awardsRouter = router({
  // awards.list (Épico 7, P1).
  list: protectedProcedure.input(z.object({ householdId: z.string() })).query(async ({ input }) => {
    const result = await callService<{ awards: MonthlyAward[] }>(
      env.GAMIFICATION_SERVICE_URL,
      `/households/${input.householdId}/awards`,
      env.INTERNAL_SERVICE_SECRET,
    );
    return result.data.awards;
  }),

  // awards.markPaid (paidAt) (Épico 7, P1).
  markPaid: protectedProcedure
    .input(z.object({ householdId: z.string(), awardId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ award: MonthlyAward }>(
        env.GAMIFICATION_SERVICE_URL,
        `/households/${input.householdId}/awards/${input.awardId}/mark-paid`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "PATCH", body: { actingUserId: ctx.user.id } },
      );
      return result.data.award;
    }),
});
