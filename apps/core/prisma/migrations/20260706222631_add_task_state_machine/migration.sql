-- tasks.setStatus com máquina de estados + startedAt/finishedAt (Épico 4, P0)
-- Hand-written: `prisma migrate dev` refuses to run non-interactively when
-- an enum value is removed (COMPLETED -> DONE), even though the tasks
-- table has zero rows at this point in development. The CASE mapping below
-- is included anyway for correctness if this ever runs against a non-empty
-- table.

BEGIN;

ALTER TYPE "TaskStatus" RENAME TO "TaskStatus_old";
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'DOING', 'DONE', 'EXPIRED');

ALTER TABLE "tasks" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "tasks" ALTER COLUMN "status" TYPE "TaskStatus" USING (
  CASE "status"::text
    WHEN 'COMPLETED' THEN 'DONE'
    ELSE "status"::text
  END
)::"TaskStatus";
ALTER TABLE "tasks" ALTER COLUMN "status" SET DEFAULT 'PENDING';

DROP TYPE "TaskStatus_old";

ALTER TABLE "tasks" ADD COLUMN "startedAt" TIMESTAMP(3);
ALTER TABLE "tasks" RENAME COLUMN "completedAt" TO "finishedAt";

COMMIT;
