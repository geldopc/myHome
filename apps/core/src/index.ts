import { coreEnvSchema, loadEnv } from "@myhome/config";
import Fastify from "fastify";

const env = loadEnv(coreEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "core",
  timestamp: new Date().toISOString(),
}));

app
  .listen({ port: env.CORE_PORT, host: "0.0.0.0" })
  .catch((error: unknown) => {
    app.log.error(error);
    process.exit(1);
  });
