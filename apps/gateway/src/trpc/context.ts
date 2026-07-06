import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";

// Minimal context for now — no authenticated user/member yet. That's the
// "Middleware de sessão: contexto tRPC com user + member" backlog item,
// which will extend this to resolve the better-auth session and attach
// { user, member } here.
export function createContext({ req, res }: CreateFastifyContextOptions) {
  return { req, res };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
