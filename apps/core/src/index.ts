import { coreEnvSchema, loadEnv } from "@myhome/config";
import { buildApp } from "./app.js";
import { startExpiredTasksCron } from "./lib/expiredTasksCron.js";

const env = loadEnv(coreEnvSchema);

const app = await buildApp();

startExpiredTasksCron(app.log);

app.listen({ port: env.CORE_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
