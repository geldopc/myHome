import { awardsRouter, cashboxRouter } from "./cashbox.js";
import { householdRouter } from "./household.js";
import { pointsRouter } from "./points.js";
import { taskRouter } from "./task.js";
import { taskTemplateRouter } from "./taskTemplate.js";
import { publicProcedure, router } from "./trpc.js";

export const appRouter = router({
  // Placeholder proving the tRPC wire-up end to end.
  health: publicProcedure.query(() => ({
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  })),
  household: householdRouter,
  task: taskRouter,
  taskTemplate: taskTemplateRouter,
  points: pointsRouter,
  cashbox: cashboxRouter,
  awards: awardsRouter,
});

export type AppRouter = typeof appRouter;
