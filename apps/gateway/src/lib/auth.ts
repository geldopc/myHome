import { prismaAdapter } from "@better-auth/prisma-adapter";
import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { PrismaClient } from "../../generated/prisma/client.js";

const env = loadEnv(gatewayEnvSchema);

const prisma = new PrismaClient({
  adapter: new PrismaPg(env.GATEWAY_DATABASE_URL),
});

// clientId accepts multiple valid audiences: the "Web application" client
// (used for the server-side redirect flow, e.g. this session's own
// sign-in/social smoke tests) plus apps/mobile's native Android/iOS
// clients, whose ID tokens carry a different `aud` claim.
const googleClientIds = [env.GOOGLE_CLIENT_ID, ...env.GOOGLE_NATIVE_CLIENT_IDS];

const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  socialProviders: {
    google: {
      clientId: googleClientIds,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  // apps/mobile authenticates via react-native-app-auth (native OAuth2/PKCE
  // against Google directly, no Expo dependency) and posts the resulting
  // ID token to /sign-in/social — bearer() makes that response include a
  // session token the app can store and send back as
  // "Authorization: Bearer <token>" instead of a cookie, which RN has none
  // of.
  plugins: [bearer()],
});

export { auth };
