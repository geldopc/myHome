/*
  Warnings:

  - Added the required column `treasurerId` to the `cashboxes` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "cashbox_entries" ADD COLUMN     "confirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "confirmedByMemberId" TEXT;

-- AlterTable
ALTER TABLE "cashboxes" ADD COLUMN     "monthlyGoal" INTEGER,
ADD COLUMN     "treasurerId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "monthly_awards" ADD COLUMN     "paidAt" TIMESTAMP(3);
