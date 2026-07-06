import { coreEnvSchema, loadEnv } from "@myhome/config";
import Fastify from "fastify";
import { verifyInternalAuth } from "./plugins/verifyInternalAuth.js";
import { householdsRoutes } from "./routes/households.js";

const env = loadEnv(coreEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "core",
  timestamp: new Date().toISOString(),
}));

await verifyInternalAuth(app, env.INTERNAL_SERVICE_SECRET);
await app.register(householdsRoutes);

app.listen({ port: env.CORE_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
