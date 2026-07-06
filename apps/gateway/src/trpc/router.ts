import { householdRouter } from "./household.js";
import { taskRouter } from "./task.js";
import { publicProcedure, router } from "./trpc.js";

export const appRouter = router({
  // Placeholder proving the tRPC wire-up end to end.
  health: publicProcedure.query(() => ({
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  })),
  household: householdRouter,
  task: taskRouter,
});

export type AppRouter = typeof appRouter;
