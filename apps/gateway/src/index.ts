import { gatewayEnvSchema, loadEnv } from "@myhome/config";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { auth } from "./lib/auth.js";
import { createContext } from "./trpc/context.js";
import { appRouter } from "./trpc/router.js";

const env = loadEnv(gatewayEnvSchema);

const app = Fastify({ logger: true });

app.get("/healthz", async () => ({
  status: "ok",
  service: "gateway",
  timestamp: new Date().toISOString(),
}));

app.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",
  async handler(request, reply) {
    const url = new URL(request.url, `http://${request.headers.host}`);

    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        for (const item of value) headers.append(key, item);
      } else {
        headers.append(key, value);
      }
    }

    const webRequest = new Request(url, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : JSON.stringify(request.body),
    });

    const response = await auth.handler(webRequest);

    reply.status(response.status);
    response.headers.forEach((value: string, key: string) => {
      reply.header(key, value);
    });

    const responseBody = await response.text();
    return reply.send(responseBody);
  },
});

app.register(fastifyTRPCPlugin, {
  prefix: "/trpc",
  trpcOptions: { router: appRouter, createContext },
});

app.listen({ port: env.GATEWAY_PORT, host: "0.0.0.0" }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
