import { coreEnvSchema, loadEnv } from "@myhome/config";
import { publishEvent, TASK_COMPLETED_SUBJECT, taskCompletedSchema } from "@myhome/events";
import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";

const env = loadEnv(coreEnvSchema);

type TaskStatus = "PENDING" | "DOING" | "DONE" | "EXPIRED";

// tasks.setStatus com máquina de estados (Épico 4, P0). Only forward moves
// along PENDING -> DOING -> DONE are allowed here; EXPIRED is set by the
// (separate, not-yet-built) overdue cron, not this endpoint.
const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  PENDING: ["DOING"],
  DOING: ["DONE"],
  DONE: [],
  EXPIRED: [],
};

type SetStatusBody = {
  status: TaskStatus;
  actingUserId: string;
};

export async function tasksRoutes(app: FastifyInstance): Promise<void> {
  app.patch<{ Params: { taskId: string }; Body: SetStatusBody }>(
    "/tasks/:taskId/status",
    async (request, reply) => {
      const { taskId } = request.params;
      const { status: nextStatus, actingUserId } = request.body;

      const task = await prisma.task.findUnique({ where: { id: taskId } });
      if (!task) {
        return reply.status(404).send({ error: "Task not found" });
      }

      if (!ALLOWED_TRANSITIONS[task.status].includes(nextStatus)) {
        return reply.status(400).send({
          error: `Cannot transition from ${task.status} to ${nextStatus}`,
        });
      }

      const actingMember = await prisma.member.findFirst({
        where: { householdId: task.householdId, userId: actingUserId },
      });
      if (!actingMember || actingMember.id !== task.assigneeMemberId) {
        return reply.status(403).send({ error: "Only the assignee can change this task's status" });
      }

      const now = new Date();
      const updated = await prisma.task.update({
        where: { id: taskId },
        data:
          nextStatus === "DOING"
            ? { status: "DOING", startedAt: now }
            : { status: "DONE", finishedAt: now, completedByMemberId: actingMember.id },
      });

      // Publicar task.completed no DONE (Épico 4, P0).
      if (nextStatus === "DONE") {
        await publishEvent(env.NATS_URL, TASK_COMPLETED_SUBJECT, taskCompletedSchema, {
          taskId: updated.id,
          householdId: updated.householdId,
          completedByMemberId: actingMember.id,
          pointValue: updated.pointValue,
          finishedAt: updated.finishedAt?.toISOString() ?? now.toISOString(),
        });
      }

      return reply.send({ task: updated });
    },
  );
}
