import type { FastifyInstance } from "fastify";
import { handleForbidden, requireRole } from "../lib/authorize.js";
import { distributeTasks, NoEligibleMembersError } from "../lib/distributeTasks.js";
import { prisma } from "../lib/prisma.js";
import { InvalidWeekStartError, parseWeekStart, weekDueAt, weekEndExclusive } from "../lib/week.js";

type DistributeBody = { weekStart: string; actingUserId: string };
type AssignBody = {
  weekStart: string;
  assignments: Array<{ templateId: string; memberId: string }>;
  actingUserId: string;
};
type WeekQuery = { weekStart: string };

function parseWeekStartOrReply(
  weekStart: string,
  reply: { status: (code: number) => { send: (body: unknown) => unknown } },
): Date | undefined {
  try {
    return parseWeekStart(weekStart);
  } catch (error) {
    if (error instanceof InvalidWeekStartError) {
      reply.status(400).send({ error: error.message });
      return undefined;
    }
    throw error;
  }
}

// tasks.distribute / tasks.assign / tasks.week (Épico 4 P0 + Épico 5 P1).
// distribute is stateless — it runs the balancing algorithm and returns a
// draft, writing nothing — so the client can let the user tweak it before
// tasks.assign persists the real Task rows.
export async function taskDistributionRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { householdId: string }; Body: DistributeBody }>(
    "/households/:householdId/tasks/distribute",
    async (request, reply) => {
      const { householdId } = request.params;
      const { weekStart, actingUserId } = request.body;

      const actingMember = await prisma.member.findFirst({
        where: { householdId, userId: actingUserId },
      });
      if (!actingMember) {
        return reply.status(403).send({ error: "Not a member of this household" });
      }

      const parsedWeekStart = parseWeekStartOrReply(weekStart, reply);
      if (!parsedWeekStart) {
        return;
      }

      const [members, templates] = await Promise.all([
        prisma.member.findMany({ where: { householdId } }),
        prisma.taskTemplate.findMany({ where: { OR: [{ householdId }, { householdId: null }] } }),
      ]);

      let assignments: ReturnType<typeof distributeTasks>;
      try {
        assignments = distributeTasks(
          members.map((m) => ({ memberId: m.id, role: m.role })),
          templates.map((t) => ({ templateId: t.id, defaultPoints: t.defaultPoints })),
        );
      } catch (error) {
        if (error instanceof NoEligibleMembersError) {
          return reply.status(422).send({ error: error.message });
        }
        throw error;
      }

      const templateById = new Map(templates.map((t) => [t.id, t]));

      return reply.send({
        weekStart: parsedWeekStart.toISOString(),
        weekEnd: weekEndExclusive(parsedWeekStart).toISOString(),
        assignments: assignments.map((a) => {
          const template = templateById.get(a.templateId);
          return {
            templateId: a.templateId,
            templateName: template?.name,
            defaultPoints: template?.defaultPoints,
            memberId: a.memberId,
          };
        }),
      });
    },
  );

  app.post<{ Params: { householdId: string }; Body: AssignBody }>(
    "/households/:householdId/tasks/assign",
    async (request, reply) => {
      const { householdId } = request.params;
      const { weekStart, assignments, actingUserId } = request.body;

      try {
        await requireRole(householdId, actingUserId, ["ADMIN"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const parsedWeekStart = parseWeekStartOrReply(weekStart, reply);
      if (!parsedWeekStart) {
        return;
      }

      if (!Array.isArray(assignments) || assignments.length === 0) {
        return reply.status(400).send({ error: "assignments must be a non-empty array" });
      }

      const dueAt = weekDueAt(parsedWeekStart);
      const templateIds = assignments.map((a) => a.templateId);
      const memberIds = assignments.map((a) => a.memberId);

      const [templates, members] = await Promise.all([
        prisma.taskTemplate.findMany({
          where: { id: { in: templateIds }, OR: [{ householdId }, { householdId: null }] },
        }),
        prisma.member.findMany({
          where: { id: { in: memberIds }, householdId, role: { not: "VIEWER" } },
        }),
      ]);

      const templateById = new Map(templates.map((t) => [t.id, t]));
      const memberIdSet = new Set(members.map((m) => m.id));

      const validatedAssignments: Array<{
        template: (typeof templates)[number];
        memberId: string;
      }> = [];
      for (const assignment of assignments) {
        const template = templateById.get(assignment.templateId);
        if (!template) {
          return reply.status(400).send({ error: `Unknown templateId ${assignment.templateId}` });
        }
        if (!memberIdSet.has(assignment.memberId)) {
          return reply.status(400).send({
            error: `memberId ${assignment.memberId} is not an eligible member of this household`,
          });
        }
        validatedAssignments.push({ template, memberId: assignment.memberId });
      }

      const createdTasks = await prisma.$transaction(
        validatedAssignments.map(({ template, memberId }) =>
          prisma.task.create({
            data: {
              householdId,
              title: template.name,
              pointValue: template.defaultPoints,
              assigneeMemberId: memberId,
              dueAt,
            },
          }),
        ),
      );

      return reply.status(201).send({ tasks: createdTasks });
    },
  );

  app.get<{ Params: { householdId: string }; Querystring: WeekQuery }>(
    "/households/:householdId/tasks/week",
    async (request, reply) => {
      const { householdId } = request.params;
      const { weekStart } = request.query;

      const parsedWeekStart = parseWeekStartOrReply(weekStart, reply);
      if (!parsedWeekStart) {
        return;
      }

      const tasks = await prisma.task.findMany({
        where: {
          householdId,
          dueAt: { gte: parsedWeekStart, lt: weekEndExclusive(parsedWeekStart) },
        },
        orderBy: { dueAt: "asc" },
      });

      return reply.send({ weekStart: parsedWeekStart.toISOString(), tasks });
    },
  );
}
