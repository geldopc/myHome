import { loadEnv, notificationEnvSchema } from "@myhome/config";
import Fastify from "fastify";

const env = loadEnv(notificationEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "notification",
  timestamp: new Date().toISOString(),
}));

app
  .listen({ port: env.NOTIFICATION_PORT, host: "0.0.0.0" })
  .catch((error: unknown) => {
    app.log.error(error);
    process.exit(1);
  });
