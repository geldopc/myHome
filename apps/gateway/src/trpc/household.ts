import { callService, gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

const memberRoleSchema = z.enum(["ADMIN", "MEMBER", "TREASURER", "VIEWER"]);
type MemberRole = z.infer<typeof memberRoleSchema>;

type Member = {
  id: string;
  householdId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
};

type Household = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  members: Member[];
};

type HouseholdSummary = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
};

export const householdRouter = router({
  // household.get (Épico 8, P1) — name + inviteCode for the Casa/Perfil
  // screen.
  get: protectedProcedure.input(z.object({ householdId: z.string() })).query(async ({ input }) => {
    const result = await callService<{ household: HouseholdSummary }>(
      env.CORE_SERVICE_URL,
      `/households/${input.householdId}`,
      env.INTERNAL_SERVICE_SECRET,
    );
    return result.data.household;
  }),

  // household.create + papel ADMIN automático ao criador (Épico 3, P0).
  create: protectedProcedure
    .input(z.object({ name: z.string().min(1).max(60) }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ household: Household }>(
        env.CORE_SERVICE_URL,
        "/households",
        env.INTERNAL_SERVICE_SECRET,
        { method: "POST", body: { name: input.name, userId: ctx.user.id } },
      );
      return result.data.household;
    }),

  // inviteCode: joinByCode (Épico 3, P1).
  join: protectedProcedure
    .input(z.object({ inviteCode: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ household: Household; member: Member }>(
        env.CORE_SERVICE_URL,
        "/households/join",
        env.INTERNAL_SERVICE_SECRET,
        { method: "POST", body: { inviteCode: input.inviteCode, userId: ctx.user.id } },
      );
      return result.data;
    }),

  // inviteCode: rotateInviteCode (Épico 3, P1) — core enforces ADMIN-only.
  rotateInviteCode: protectedProcedure
    .input(z.object({ householdId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ household: Household }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/rotate-invite-code`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "POST", body: { actingUserId: ctx.user.id } },
      );
      return result.data.household;
    }),

  // household.members (Épico 3, P1).
  members: protectedProcedure
    .input(z.object({ householdId: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{ members: Member[] }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/members`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data.members;
    }),

  // household.members: updateRole (Épico 3, P1) — core enforces ADMIN-only.
  updateMemberRole: protectedProcedure
    .input(z.object({ householdId: z.string(), memberId: z.string(), role: memberRoleSchema }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ member: Member }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/members/${input.memberId}`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "PATCH",
          body: { role: input.role, actingUserId: ctx.user.id },
        },
      );
      return result.data.member;
    }),
});
