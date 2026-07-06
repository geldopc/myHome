import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { callService } from "../lib/serviceClient.js";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

type MemberRole = "ADMIN" | "MEMBER" | "TREASURER" | "VIEWER";

type Household = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  members: Array<{
    id: string;
    householdId: string;
    userId: string;
    role: MemberRole;
    joinedAt: string;
  }>;
};

export const householdRouter = router({
  // household.create + papel ADMIN automático ao criador (Épico 3, P0).
  create: protectedProcedure
    .input(z.object({ name: z.string().min(1).max(60) }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ household: Household }>(
        env.CORE_SERVICE_URL,
        "/households",
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: { name: input.name, userId: ctx.user.id },
        },
      );

      return result.data.household;
    }),
});
