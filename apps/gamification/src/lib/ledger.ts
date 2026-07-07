import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "./prisma.js";

const UNIQUE_CONSTRAINT_VIOLATION = "P2002";

export type TaskCompletedEvent = {
  taskId: string;
  householdId: string;
  completedByMemberId: string;
  pointValue: number;
};

// Extracted from the NATS consumer so idempotency is unit-testable without
// spinning up NATS — @@unique([reason, sourceEventId]) on PointLedger is
// what actually enforces it; this just translates the resulting P2002 into
// a clean "already credited" result instead of throwing.
export async function creditTaskCompleted(
  event: TaskCompletedEvent,
): Promise<{ credited: boolean }> {
  try {
    await prisma.pointLedger.create({
      data: {
        householdId: event.householdId,
        memberId: event.completedByMemberId,
        points: event.pointValue,
        reason: "TASK_COMPLETED",
        sourceEventId: event.taskId,
      },
    });
    return { credited: true };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === UNIQUE_CONSTRAINT_VIOLATION
    ) {
      return { credited: false };
    }
    throw error;
  }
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
