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
});
