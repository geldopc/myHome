import { prismaAdapter } from "@better-auth/prisma-adapter";
import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { PrismaClient } from "../../generated/prisma/client.js";

const env = loadEnv(gatewayEnvSchema);

const prisma = new PrismaClient({
  adapter: new PrismaPg(env.GATEWAY_DATABASE_URL),
});

const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
});

export { auth };
