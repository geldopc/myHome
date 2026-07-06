import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import Fastify from "fastify";
import { verifyInternalAuth } from "./plugins/verifyInternalAuth.js";

const env = loadEnv(gamificationEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "gamification",
  timestamp: new Date().toISOString(),
}));

await verifyInternalAuth(app, env.INTERNAL_SERVICE_SECRET);

app.listen({ port: env.GAMIFICATION_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
