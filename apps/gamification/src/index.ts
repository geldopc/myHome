import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import { buildApp } from "./app.js";
import { startTaskCompletedConsumer } from "./consumers/taskCompleted.js";
import { startTaskExpiredConsumer } from "./consumers/taskExpired.js";
import { startMonthEndCron } from "./lib/monthEndCron.js";

const env = loadEnv(gamificationEnvSchema);

const app = await buildApp();

await startTaskCompletedConsumer(env.NATS_URL, app.log);
await startTaskExpiredConsumer(env.NATS_URL, app.log);
startMonthEndCron(app.log);

app.listen({ port: env.GAMIFICATION_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
