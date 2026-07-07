import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import { MONTH_CLOSED_SUBJECT, monthClosedSchema, publishEvent } from "@myhome/events";
import type { FastifyBaseLogger } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { parseMonthRange } from "./month.js";
import { prisma } from "./prisma.js";

const env = loadEnv(gamificationEnvSchema);
const UNIQUE_CONSTRAINT_VIOLATION = "P2002";
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

function previousMonthString(reference: Date): string {
  const prev = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() - 1, 1));
  return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Cron fim do mês: apura vencedor, cria MonthlyAward, evento month.closed
// (Épico 6, P1). Idempotent via MonthlyAward's @@unique([householdId,
// month]) — closeMonth can safely be called more than once for the same
// month (the hourly interval re-checks every household, not just newly
// closed ones). Households with zero ledger activity in the month are
// skipped — there's no one to award.
export async function closeMonth(
  month: string,
  logger: FastifyBaseLogger,
): Promise<{ awarded: number }> {
  const { start, end } = parseMonthRange(month);

  const activeHouseholds = await prisma.pointLedger.findMany({
    where: { createdAt: { gte: start, lt: end } },
    distinct: ["householdId"],
    select: { householdId: true },
  });

  let awarded = 0;
  for (const { householdId } of activeHouseholds) {
    const grouped = await prisma.pointLedger.groupBy({
      by: ["memberId"],
      where: { householdId, createdAt: { gte: start, lt: end } },
      _sum: { points: true },
    });
    if (grouped.length === 0) {
      continue;
    }

    const winner = grouped.reduce((best, current) =>
      (current._sum.points ?? 0) > (best._sum.points ?? 0) ? current : best,
    );
    const totalPoints = winner._sum.points ?? 0;

    try {
      const award = await prisma.monthlyAward.create({
        data: { householdId, month, winnerMemberId: winner.memberId, totalPoints },
      });

      await publishEvent(env.NATS_URL, MONTH_CLOSED_SUBJECT, monthClosedSchema, {
        householdId: award.householdId,
        month: award.month,
        winnerMemberId: award.winnerMemberId,
        totalPoints: award.totalPoints,
      });

      logger.info({ householdId, month, winnerMemberId: winner.memberId }, "Closed month");
      awarded += 1;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        continue;
      }
      throw error;
    }
  }

  return { awarded };
}

export function startMonthEndCron(logger: FastifyBaseLogger): void {
  const run = () => void closeMonth(previousMonthString(new Date()), logger);
  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
