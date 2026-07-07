import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import Fastify, { type FastifyInstance } from "fastify";
import { verifyInternalAuth } from "./plugins/verifyInternalAuth.js";
import { cashboxRoutes } from "./routes/cashbox.js";
import { pointsRoutes } from "./routes/points.js";
import { weeklyGoalRoutes } from "./routes/weeklyGoal.js";

// Split from index.ts so integration tests can build the app (health check
// + internal-auth hook + routes) without also starting the HTTP listener or
// the NATS consumers.
export async function buildApp(): Promise<FastifyInstance> {
  const env = loadEnv(gamificationEnvSchema);

  const app = Fastify({ logger: true });

  app.get("/healthz", async () => ({
    status: "ok",
    service: "gamification",
    timestamp: new Date().toISOString(),
  }));

  await verifyInternalAuth(app, env.INTERNAL_SERVICE_SECRET);
  await app.register(pointsRoutes);
  await app.register(weeklyGoalRoutes);
  await app.register(cashboxRoutes);

  return app;
}
