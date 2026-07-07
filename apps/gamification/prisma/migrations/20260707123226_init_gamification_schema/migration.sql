-- CreateEnum
CREATE TYPE "PointLedgerReason" AS ENUM ('TASK_COMPLETED', 'TASK_EXPIRED_PENALTY', 'MANUAL_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "CashboxEntryType" AS ENUM ('DEPOSIT', 'WITHDRAWAL');

-- CreateTable
CREATE TABLE "point_ledger" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "reason" "PointLedgerReason" NOT NULL,
    "sourceEventId" TEXT NOT NULL,
    "note" VARCHAR(280),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "point_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cashboxes" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cashboxes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cashbox_entries" (
    "id" TEXT NOT NULL,
    "cashboxId" TEXT NOT NULL,
    "type" "CashboxEntryType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "note" VARCHAR(280),
    "createdByMemberId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cashbox_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_awards" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "winnerMemberId" TEXT NOT NULL,
    "totalPoints" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_awards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "point_ledger_householdId_idx" ON "point_ledger"("householdId");

-- CreateIndex
CREATE INDEX "point_ledger_memberId_idx" ON "point_ledger"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "point_ledger_reason_sourceEventId_key" ON "point_ledger"("reason", "sourceEventId");

-- CreateIndex
CREATE UNIQUE INDEX "cashboxes_householdId_key" ON "cashboxes"("householdId");

-- CreateIndex
CREATE INDEX "cashbox_entries_cashboxId_idx" ON "cashbox_entries"("cashboxId");

-- CreateIndex
CREATE INDEX "monthly_awards_householdId_idx" ON "monthly_awards"("householdId");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_awards_householdId_month_key" ON "monthly_awards"("householdId", "month");

-- AddForeignKey
ALTER TABLE "cashbox_entries" ADD CONSTRAINT "cashbox_entries_cashboxId_fkey" FOREIGN KEY ("cashboxId") REFERENCES "cashboxes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
