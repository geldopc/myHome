import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "./prisma.js";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

export type TaskCompletedEvent = {
  taskId: string;
  householdId: string;
  completedByMemberId: string;
  pointValue: number;
};

export type TaskExpiredEvent = {
  taskId: string;
  householdId: string;
  assigneeMemberId: string | null;
  pointValue: number;
};

type LedgerReason = "TASK_COMPLETED" | "TASK_EXPIRED_PENALTY" | "MANUAL_ADJUSTMENT";

// Idempotency comes entirely from PointLedger's @@unique([reason,
// sourceEventId]) — this just translates the resulting P2002 into a clean
// "already recorded" result instead of propagating the Prisma error, so
// every consumer (credit or debit) can safely be called more than once for
// the same source event.
async function writeLedgerEntry(input: {
  householdId: string;
  memberId: string;
  points: number;
  reason: LedgerReason;
  sourceEventId: string;
  note?: string;
}): Promise<{ recorded: boolean }> {
  try {
    await prisma.pointLedger.create({ data: input });
    return { recorded: true };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === UNIQUE_CONSTRAINT_VIOLATION
    ) {
      return { recorded: false };
    }
    throw error;
  }
}

export async function creditTaskCompleted(
  event: TaskCompletedEvent,
): Promise<{ credited: boolean }> {
  const { recorded } = await writeLedgerEntry({
    householdId: event.householdId,
    memberId: event.completedByMemberId,
    points: event.pointValue,
    reason: "TASK_COMPLETED",
    sourceEventId: event.taskId,
  });
  return { credited: recorded };
}

// Consumer: task.expired -> débito de penaltyPoints (Épico 6, P1). The
// penalty equals the task's own pointValue — losing a task costs exactly
// what completing it would have earned. Tasks with no assignee (shouldn't
// happen today since tasks.assign always sets one, but the field is
// nullable) have no one to penalize, so this is a no-op.
export async function debitTaskExpired(event: TaskExpiredEvent): Promise<{ debited: boolean }> {
  if (!event.assigneeMemberId) {
    return { debited: false };
  }

  const { recorded } = await writeLedgerEntry({
    householdId: event.householdId,
    memberId: event.assigneeMemberId,
    points: -event.pointValue,
    reason: "TASK_EXPIRED_PENALTY",
    sourceEventId: event.taskId,
  });
  return { debited: recorded };
}

// Saldo (Épico 6, P0/P1) — sum of every ledger entry for the member,
// credits and debits alike.
export async function getMemberBalance(memberId: string): Promise<number> {
  const result = await prisma.pointLedger.aggregate({
    where: { memberId },
    _sum: { points: true },
  });
  return result._sum.points ?? 0;
}
