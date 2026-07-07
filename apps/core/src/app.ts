import { coreEnvSchema, loadEnv } from "@myhome/config";
import Fastify, { type FastifyInstance } from "fastify";
import { verifyInternalAuth } from "./plugins/verifyInternalAuth.js";
import { householdsRoutes } from "./routes/households.js";
import { taskDistributionRoutes } from "./routes/taskDistribution.js";
import { tasksRoutes } from "./routes/tasks.js";
import { taskTemplatesRoutes } from "./routes/taskTemplates.js";

// Split from index.ts so integration tests can build the app (routes +
// internal-auth hook) without also starting the HTTP listener or the
// expired-tasks cron.
export async function buildApp(): Promise<FastifyInstance> {
  const env = loadEnv(coreEnvSchema);

  const app = Fastify({ logger: true });

  app.get("/healthz", async () => ({
    status: "ok",
    service: "core",
    timestamp: new Date().toISOString(),
  }));

  await verifyInternalAuth(app, env.INTERNAL_SERVICE_SECRET);
  await app.register(householdsRoutes);
  await app.register(taskTemplatesRoutes);
  await app.register(tasksRoutes);
  await app.register(taskDistributionRoutes);

  return app;
}
