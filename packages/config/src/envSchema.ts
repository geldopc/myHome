import { z } from "zod";

const portSchema = z.coerce.number().int().min(1).max(65535);

const gatewayEnvSchema = z.object({
  GATEWAY_PORT: portSchema.default(4000),
  GATEWAY_DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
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
