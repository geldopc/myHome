import { gamificationEnvSchema, loadEnv } from "@myhome/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

const env = loadEnv(gamificationEnvSchema);

export const prisma = new PrismaClient({
  adapter: new PrismaPg(env.GAMIFICATION_DATABASE_URL),
});
