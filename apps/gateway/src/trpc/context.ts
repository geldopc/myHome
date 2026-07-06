import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { auth } from "../lib/auth.js";

function toWebHeaders(nodeHeaders: CreateFastifyContextOptions["req"]["headers"]): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeHeaders)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.append(key, value);
    }
  }
  return headers;
}

export async function createContext({ req, res }: CreateFastifyContextOptions) {
  const sessionResult = await auth.api.getSession({ headers: toWebHeaders(req.headers) });

  return {
    req,
    res,
    user: sessionResult?.user ?? null,
    session: sessionResult?.session ?? null,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
