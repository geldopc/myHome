import { coreEnvSchema, loadEnv } from "@myhome/config";
import Fastify from "fastify";
import { startExpiredTasksCron } from "./lib/expiredTasksCron.js";
import { verifyInternalAuth } from "./plugins/verifyInternalAuth.js";
import { householdsRoutes } from "./routes/households.js";
import { tasksRoutes } from "./routes/tasks.js";
import { taskTemplatesRoutes } from "./routes/taskTemplates.js";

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

startExpiredTasksCron(app.log);

app.listen({ port: env.CORE_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
