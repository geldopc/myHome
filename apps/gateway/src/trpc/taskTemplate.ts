import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { callService } from "../lib/serviceClient.js";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

type TaskTemplate = {
  id: string;
  householdId: string | null;
  name: string;
  defaultPoints: number;
  createdAt: string;
};

// tasks.templates.* CRUD (Épico 4, P1). Core enforces ADMIN-only for
// create/update/delete and rejects modifications to global (householdId
// null) templates.
export const taskTemplateRouter = router({
  list: protectedProcedure.input(z.object({ householdId: z.string() })).query(async ({ input }) => {
    const result = await callService<{ taskTemplates: TaskTemplate[] }>(
      env.CORE_SERVICE_URL,
      `/households/${input.householdId}/task-templates`,
      env.INTERNAL_SERVICE_SECRET,
    );
    return result.data.taskTemplates;
  }),

  create: protectedProcedure
    .input(
      z.object({
        householdId: z.string(),
        name: z.string().min(1).max(120),
        defaultPoints: z.number().int().positive(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ taskTemplate: TaskTemplate }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/task-templates`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: { name: input.name, defaultPoints: input.defaultPoints, actingUserId: ctx.user.id },
        },
      );
      return result.data.taskTemplate;
    }),

  update: protectedProcedure
    .input(
      z.object({
        templateId: z.string(),
        name: z.string().min(1).max(120).optional(),
        defaultPoints: z.number().int().positive().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ taskTemplate: TaskTemplate }>(
        env.CORE_SERVICE_URL,
        `/task-templates/${input.templateId}`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "PATCH",
          body: {
            name: input.name,
            defaultPoints: input.defaultPoints,
            actingUserId: ctx.user.id,
          },
        },
      );
      return result.data.taskTemplate;
    }),

  delete: protectedProcedure
    .input(z.object({ templateId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await callService(
        env.CORE_SERVICE_URL,
        `/task-templates/${input.templateId}?actingUserId=${encodeURIComponent(ctx.user.id)}`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "DELETE" },
      );
      return { success: true };
    }),
});
