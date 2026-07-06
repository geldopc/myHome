import { coreEnvSchema, loadEnv } from "@myhome/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const env = loadEnv(coreEnvSchema);

export const prisma = new PrismaClient({
  adapter: new PrismaPg(env.CORE_DATABASE_URL),
});
