import type { FastifyInstance } from "fastify";
import { handleForbidden, requireRole } from "../lib/authorize.js";
import { prisma } from "../lib/prisma.js";

type CreateTemplateBody = { name: string; defaultPoints: number; actingUserId: string };
type UpdateTemplateBody = { name?: string; defaultPoints?: number; actingUserId: string };
type DeleteTemplateQuery = { actingUserId: string };

function isValidName(name: string): boolean {
  return name.trim().length > 0 && name.length <= 120;
}

function isValidPoints(points: number): boolean {
  return Number.isInteger(points) && points > 0;
}

// tasks.templates.* CRUD (Épico 4, P1). Templates with householdId = null are
// the global pre-seeded set (see prisma/seed.ts) and are read-only here —
// only house-scoped templates (created below) can be updated/deleted.
export async function taskTemplatesRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId/task-templates",
    async (request, reply) => {
      const templates = await prisma.taskTemplate.findMany({
        where: { OR: [{ householdId: request.params.householdId }, { householdId: null }] },
        orderBy: { name: "asc" },
      });
      return reply.send({ taskTemplates: templates });
    },
  );

  app.post<{ Params: { householdId: string }; Body: CreateTemplateBody }>(
    "/households/:householdId/task-templates",
    async (request, reply) => {
      const { householdId } = request.params;
      const { name, defaultPoints, actingUserId } = request.body;

      try {
        await requireRole(householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      if (!isValidName(name)) {
        return reply.status(400).send({ error: "name must be 1-120 characters" });
      }
      if (!isValidPoints(defaultPoints)) {
        return reply.status(400).send({ error: "defaultPoints must be a positive integer" });
      }

      const template = await prisma.taskTemplate.create({
        data: { householdId, name: name.trim(), defaultPoints },
      });

      return reply.status(201).send({ taskTemplate: template });
    },
  );

  app.patch<{ Params: { templateId: string }; Body: UpdateTemplateBody }>(
    "/task-templates/:templateId",
    async (request, reply) => {
      const { templateId } = request.params;
      const { name, defaultPoints, actingUserId } = request.body;

      const template = await prisma.taskTemplate.findUnique({ where: { id: templateId } });
      if (!template) {
        return reply.status(404).send({ error: "Task template not found" });
      }
      if (!template.householdId) {
        return reply.status(403).send({ error: "Global templates cannot be modified" });
      }

      try {
        await requireRole(template.householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      if (name !== undefined && !isValidName(name)) {
        return reply.status(400).send({ error: "name must be 1-120 characters" });
      }
      if (defaultPoints !== undefined && !isValidPoints(defaultPoints)) {
        return reply.status(400).send({ error: "defaultPoints must be a positive integer" });
      }

      const updated = await prisma.taskTemplate.update({
        where: { id: templateId },
        data: {
          ...(name !== undefined ? { name: name.trim() } : {}),
          ...(defaultPoints !== undefined ? { defaultPoints } : {}),
        },
      });

      return reply.send({ taskTemplate: updated });
    },
  );

  app.delete<{ Params: { templateId: string }; Querystring: DeleteTemplateQuery }>(
    "/task-templates/:templateId",
    async (request, reply) => {
      const { templateId } = request.params;
      const { actingUserId } = request.query;

      const template = await prisma.taskTemplate.findUnique({ where: { id: templateId } });
      if (!template) {
        return reply.status(404).send({ error: "Task template not found" });
      }
      if (!template.householdId) {
        return reply.status(403).send({ error: "Global templates cannot be deleted" });
      }

      try {
        await requireRole(template.householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      await prisma.taskTemplate.delete({ where: { id: templateId } });
      return reply.status(204).send();
    },
  );
}
