import type { FastifyInstance } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import {
  fetchHouseholdMembers,
  handleForbidden,
  requireAdminRole,
  requireHouseholdRole,
} from "../lib/authorize.js";
import { prisma } from "../lib/prisma.js";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

type CreateCashboxBody = { treasurerId: string; monthlyGoal?: number; actingUserId: string };
type AddEntryBody = { amount: number; note?: string; actingUserId: string };
type ConfirmEntryBody = { actingUserId: string };
type MarkPaidBody = { actingUserId: string };

function isValidAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount > 0;
}

// cashbox.get + criação com treasurerId e monthlyGoal (Épico 7, P1).
// addEntry / confirmEntry / awards.list / awards.markPaid (Épico 7, P1).
export async function cashboxRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { householdId: string }; Body: CreateCashboxBody }>(
    "/households/:householdId/cashbox",
    async (request, reply) => {
      const { householdId } = request.params;
      const { treasurerId, monthlyGoal, actingUserId } = request.body;

      try {
        await requireAdminRole(householdId, actingUserId);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const members = await fetchHouseholdMembers(householdId);
      const treasurer = members.find((m) => m.id === treasurerId);
      if (!treasurer || treasurer.role !== "TREASURER") {
        return reply
          .status(400)
          .send({ error: "treasurerId must be a member with role TREASURER" });
      }
      if (monthlyGoal !== undefined && (!Number.isInteger(monthlyGoal) || monthlyGoal <= 0)) {
        return reply.status(400).send({ error: "monthlyGoal must be a positive integer" });
      }

      try {
        const cashbox = await prisma.cashbox.create({
          data: { householdId, treasurerId, monthlyGoal: monthlyGoal ?? null },
        });
        return reply.status(201).send({ cashbox });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === UNIQUE_CONSTRAINT_VIOLATION
        ) {
          return reply.status(409).send({ error: "This household already has a cashbox" });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId/cashbox",
    async (request, reply) => {
      const cashbox = await prisma.cashbox.findUnique({
        where: { householdId: request.params.householdId },
      });
      if (!cashbox) {
        return reply.status(404).send({ error: "This household has no cashbox yet" });
      }
      return reply.send({ cashbox });
    },
  );

  // addEntry (Épico 7, P1) — any household member except VIEWER can
  // register their own contribution. Always a DEPOSIT: recording a
  // withdrawal is a separate, unspecified action, not "morador registra
  // contribuição". Pending (confirmed=false) until confirmEntry.
  app.post<{ Params: { householdId: string }; Body: AddEntryBody }>(
    "/households/:householdId/cashbox/entries",
    async (request, reply) => {
      const { householdId } = request.params;
      const { amount, note, actingUserId } = request.body;

      let actingMember: { id: string };
      try {
        actingMember = await requireHouseholdRole(householdId, actingUserId, [
          "ADMIN",
          "MEMBER",
          "TREASURER",
        ]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      if (!isValidAmount(amount)) {
        return reply.status(400).send({ error: "amount must be a positive integer (cents)" });
      }

      const cashbox = await prisma.cashbox.findUnique({ where: { householdId } });
      if (!cashbox) {
        return reply.status(404).send({ error: "This household has no cashbox yet" });
      }

      const entry = await prisma.cashboxEntry.create({
        data: {
          cashboxId: cashbox.id,
          type: "DEPOSIT",
          amount,
          note: note?.trim() || null,
          createdByMemberId: actingMember.id,
        },
      });

      return reply.status(201).send({ entry });
    },
  );

  // listEntries (Épico 8, P1 — Tela Caixa needs this to show pending
  // contributions for confirmEntry to act on; the original Épico 7 CRUD
  // never added a list endpoint, only single-entry create/confirm).
  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId/cashbox/entries",
    async (request, reply) => {
      const cashbox = await prisma.cashbox.findUnique({
        where: { householdId: request.params.householdId },
      });
      if (!cashbox) {
        return reply.status(404).send({ error: "This household has no cashbox yet" });
      }

      const entries = await prisma.cashboxEntry.findMany({
        where: { cashboxId: cashbox.id },
        orderBy: { createdAt: "desc" },
      });

      return reply.send({ entries });
    },
  );

  // confirmEntry (Épico 7, P1) — TREASURER-only. Only a confirmed entry
  // affects Cashbox.balance.
  app.patch<{ Params: { householdId: string; entryId: string }; Body: ConfirmEntryBody }>(
    "/households/:householdId/cashbox/entries/:entryId/confirm",
    async (request, reply) => {
      const { householdId, entryId } = request.params;
      const { actingUserId } = request.body;

      let treasurer: { id: string };
      try {
        treasurer = await requireHouseholdRole(householdId, actingUserId, ["TREASURER"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const entry = await prisma.cashboxEntry.findUnique({
        where: { id: entryId },
        include: { cashbox: true },
      });
      if (!entry || entry.cashbox.householdId !== householdId) {
        return reply.status(404).send({ error: "Entry not found" });
      }
      if (entry.confirmed) {
        return reply.status(400).send({ error: "Entry is already confirmed" });
      }

      const delta = entry.type === "DEPOSIT" ? entry.amount : -entry.amount;
      const [confirmedEntry] = await prisma.$transaction([
        prisma.cashboxEntry.update({
          where: { id: entryId },
          data: { confirmed: true, confirmedByMemberId: treasurer.id, confirmedAt: new Date() },
        }),
        prisma.cashbox.update({
          where: { id: entry.cashboxId },
          data: { balance: { increment: delta } },
        }),
      ]);

      return reply.send({ entry: confirmedEntry });
    },
  );

  // awards.list (Épico 7, P1).
  app.get<{ Params: { householdId: string } }>(
    "/households/:householdId/awards",
    async (request, reply) => {
      const awards = await prisma.monthlyAward.findMany({
        where: { householdId: request.params.householdId },
        orderBy: { month: "desc" },
      });
      return reply.send({ awards });
    },
  );

  // awards.markPaid (Épico 7, P1) — ADMIN or TREASURER: either can
  // custody/hand over the reward; only confirmEntry is restricted to
  // TREASURER-only per the backlog wording.
  app.patch<{ Params: { householdId: string; awardId: string }; Body: MarkPaidBody }>(
    "/households/:householdId/awards/:awardId/mark-paid",
    async (request, reply) => {
      const { householdId, awardId } = request.params;
      const { actingUserId } = request.body;

      try {
        await requireHouseholdRole(householdId, actingUserId, ["ADMIN", "TREASURER"]);
      } catch (error) {
        return handleForbidden(error, reply);
      }

      const award = await prisma.monthlyAward.findUnique({ where: { id: awardId } });
      if (!award || award.householdId !== householdId) {
        return reply.status(404).send({ error: "Award not found" });
      }
      if (award.paidAt) {
        return reply.status(400).send({ error: "Award is already marked as paid" });
      }

      const updated = await prisma.monthlyAward.update({
        where: { id: awardId },
        data: { paidAt: new Date() },
      });

      return reply.send({ award: updated });
    },
  );
}
