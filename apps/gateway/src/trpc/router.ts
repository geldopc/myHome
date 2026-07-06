import { initTRPC } from "@trpc/server";
import type { Context } from "./context.js";

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

// Placeholder procedure proving the tRPC wire-up end to end. Real domain
// procedures (household.create, task.create, etc.) land as their own
// backlog items on top of this router.
export const appRouter = router({
  health: publicProcedure.query(() => ({
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  })),
});

export type AppRouter = typeof appRouter;
