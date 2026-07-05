import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import Fastify from "fastify";

const env = loadEnv(gatewayEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "gateway",
  timestamp: new Date().toISOString(),
}));

app
  .listen({ port: env.GATEWAY_PORT, host: "0.0.0.0" })
  .catch((error: unknown) => {
    app.log.error(error);
    process.exit(1);
  });
