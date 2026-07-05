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
});

const coreEnvSchema = z.object({
  CORE_PORT: portSchema.default(4001),
  CORE_DATABASE_URL: z.string().url(),
  NATS_URL: z.string().min(1),
});

const gamificationEnvSchema = z.object({
  GAMIFICATION_PORT: portSchema.default(4002),
  GAMIFICATION_DATABASE_URL: z.string().url(),
  NATS_URL: z.string().min(1),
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

    console.error("\nInvalid environment variables:\n");
    console.error(issues);
    console.error("\nFix the environment configuration and restart.\n");

    process.exit(1);
  }

  return result.data;
}

export {
  gatewayEnvSchema,
  coreEnvSchema,
  gamificationEnvSchema,
  notificationEnvSchema,
  loadEnv,
};
