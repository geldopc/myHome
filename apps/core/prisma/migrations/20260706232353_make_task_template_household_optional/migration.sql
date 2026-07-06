-- DropForeignKey
ALTER TABLE "task_templates" DROP CONSTRAINT "task_templates_householdId_fkey";

-- AlterTable
ALTER TABLE "task_templates" ALTER COLUMN "householdId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "households"("id") ON DELETE SET NULL ON UPDATE CASCADE;
