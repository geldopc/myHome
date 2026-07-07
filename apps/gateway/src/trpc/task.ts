import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { z } from "zod";
import { callService } from "../lib/serviceClient.js";
import { protectedProcedure, router } from "./trpc.js";

const env = loadEnv(gatewayEnvSchema);

const taskStatusSchema = z.enum(["PENDING", "DOING", "DONE", "EXPIRED"]);

type Task = {
  id: string;
  householdId: string;
  title: string;
  pointValue: number;
  status: z.infer<typeof taskStatusSchema>;
  assigneeMemberId: string | null;
  completedByMemberId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const distributionAssignmentSchema = z.object({
  templateId: z.string(),
  memberId: z.string(),
});

type DistributionAssignment = {
  templateId: string;
  templateName?: string;
  defaultPoints?: number;
  memberId: string;
};

export const taskRouter = router({
  // tasks.setStatus com máquina de estados (Épico 4, P0). Core enforces the
  // transition rules and the assignee-only check; publishes task.completed
  // itself when the task reaches DONE.
  setStatus: protectedProcedure
    .input(z.object({ taskId: z.string(), status: taskStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ task: Task }>(
        env.CORE_SERVICE_URL,
        `/tasks/${input.taskId}/status`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "PATCH", body: { status: input.status, actingUserId: ctx.user.id } },
      );
      return result.data.task;
    }),

  // tasks.distribute (Épico 5, P1) — stateless: runs the balancing
  // algorithm and returns a draft, writes nothing.
  distribute: protectedProcedure
    .input(z.object({ householdId: z.string(), weekStart: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{
        weekStart: string;
        weekEnd: string;
        assignments: DistributionAssignment[];
      }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/tasks/distribute`,
        env.INTERNAL_SERVICE_SECRET,
        { method: "POST", body: { weekStart: input.weekStart, actingUserId: ctx.user.id } },
      );
      return result.data;
    }),

  // tasks.assign (Épico 5, P1) — persists the (possibly manually adjusted)
  // draft as real Task rows. Core enforces ADMIN-only.
  assign: protectedProcedure
    .input(
      z.object({
        householdId: z.string(),
        weekStart: z.string(),
        assignments: z.array(distributionAssignmentSchema).min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await callService<{ tasks: Task[] }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/tasks/assign`,
        env.INTERNAL_SERVICE_SECRET,
        {
          method: "POST",
          body: {
            weekStart: input.weekStart,
            assignments: input.assignments,
            actingUserId: ctx.user.id,
          },
        },
      );
      return result.data.tasks;
    }),

  // tasks.week(weekStart) (Épico 4, P0) — grade da semana da casa.
  week: protectedProcedure
    .input(z.object({ householdId: z.string(), weekStart: z.string() }))
    .query(async ({ input }) => {
      const result = await callService<{ weekStart: string; tasks: Task[] }>(
        env.CORE_SERVICE_URL,
        `/households/${input.householdId}/tasks/week?weekStart=${encodeURIComponent(input.weekStart)}`,
        env.INTERNAL_SERVICE_SECRET,
      );
      return result.data;
    }),
});
