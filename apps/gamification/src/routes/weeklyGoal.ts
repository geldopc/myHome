import { callService, gamificationEnvSchema, loadEnv, ServiceCallError } from "@myhome/config";
import type { FastifyInstance } from "fastify";

const env = loadEnv(gamificationEnvSchema);

type CoreTask = { id: string; status: "PENDING" | "DOING" | "DONE" | "EXPIRED" };
type WeekQuery = { weekStart: string };

// Meta coletiva do time: % de conclusão semanal da casa (Épico 6, P1).
// Pure read-only aggregate — core owns Task data, so this calls core's
// tasks.week to source the week's tasks and derives the completion
// percentage here. No threshold/reward, just the metric for a progress bar.
export async function weeklyGoalRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { householdId: string }; Querystring: WeekQuery }>(
    "/households/:householdId/weekly-goal",
    async (request, reply) => {
      const { householdId } = request.params;
      const { weekStart } = request.query;

      let tasks: CoreTask[];
      try {
        const result = await callService<{ weekStart: string; tasks: CoreTask[] }>(
          env.CORE_SERVICE_URL,
          `/households/${householdId}/tasks/week?weekStart=${encodeURIComponent(weekStart)}`,
          env.INTERNAL_SERVICE_SECRET,
        );
        tasks = result.data.tasks;
      } catch (error) {
        if (error instanceof ServiceCallError && error.status === 400) {
          return reply.status(400).send({ error: "Invalid weekStart" });
        }
        throw error;
      }

      const totalTasks = tasks.length;
      const completedTasks = tasks.filter((task) => task.status === "DONE").length;
      const percentComplete =
        totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

      return reply.send({ weekStart, totalTasks, completedTasks, percentComplete });
    },
  );
}
