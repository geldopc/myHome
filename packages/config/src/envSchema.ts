import { z } from "zod";

const portSchema = z.coerce.number().int().min(1).max(65535);

const gatewayEnvSchema = z.object({
  GATEWAY_PORT: portSchema.default(4000),
  GATEWAY_DATABASE_URL: z.string().url(),
  // better-auth needs its own public-facing origin to build OAuth callback
  // URLs (e.g. GOOGLE_CLIENT_ID's redirect URI) — without it, it derives
  // the origin from the incoming request, which breaks the moment a
  // request arrives from a different host than the one registered with
  // the OAuth provider (Android emulator's 10.0.2.2 vs iOS/web's
  // localhost, or any reverse proxy in front of the gateway).
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),
  BETTER_AUTH_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  // apps/mobile's native Android/iOS OAuth clients (react-native-app-auth
  // talks to Google directly, no client secret on-device) — their ID
  // tokens carry a different `aud` claim than the Web client above, so
  // they have to be listed as additional valid audiences. Comma-separated
  // since env vars are flat strings; empty until those clients exist.
  GOOGLE_NATIVE_CLIENT_IDS: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  APPLE_CLIENT_ID: z.string().min(1),
  APPLE_CLIENT_SECRET: z.string().min(1),
  INTERNAL_SERVICE_SECRET: z.string().min(1),
  CORE_SERVICE_URL: z.string().url(),
  GAMIFICATION_SERVICE_URL: z.string().url(),
});

const coreEnvSchema = z.object({
  CORE_PORT: portSchema.default(4001),
  CORE_DATABASE_URL: z.string().url(),
  NATS_URL: z.string().min(1),
  INTERNAL_SERVICE_SECRET: z.string().min(1),
});

const gamificationEnvSchema = z.object({
  GAMIFICATION_PORT: portSchema.default(4002),
  GAMIFICATION_DATABASE_URL: z.string().url(),
  NATS_URL: z.string().min(1),
  INTERNAL_SERVICE_SECRET: z.string().min(1),
  CORE_SERVICE_URL: z.string().url(),
});

const notificationEnvSchema = z.object({
  NOTIFICATION_PORT: portSchema.default(4003),
  NATS_URL: z.string().min(1),
});

type EnvSchema =
  | typeof gatewayEnvSchema
  | typeof coreEnvSchema
  | typeof gamificationEnvSchema
  | typeof notificationEnvSchema;

function loadEnv<TSchema extends EnvSchema>(schema: TSchema): z.infer<TSchema> {
  const result = schema.safeParse(process.env);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");

    // biome-ignore lint/suspicious/noConsole: user-facing startup validation error (crash with a clear message), not debug logging
    console.error(
      `\nInvalid environment variables:\n\n${issues}\n\nFix the environment configuration and restart.\n`,
    );

    process.exit(1);
  }

  // TS can't narrow result.data against a generic bound to a union of
  // concrete Zod schemas — safeParse resolves it structurally per-branch
  // instead of algebraically against TSchema. Safe at runtime: result.data
  // always matches whichever schema branch was actually passed in.
  return result.data as z.infer<TSchema>;
}

export { coreEnvSchema, gamificationEnvSchema, gatewayEnvSchema, loadEnv, notificationEnvSchema };
