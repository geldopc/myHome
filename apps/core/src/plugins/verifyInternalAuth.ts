import {
  INTERNAL_SIGNATURE_HEADER,
  INTERNAL_TIMESTAMP_HEADER,
  verifyInternalSignature,
} from "@myhome/config";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

const EXEMPT_PATHS = new Set(["/healthz"]);

function getHeaderValue(headerValue: string | string[] | undefined): string | undefined {
  return Array.isArray(headerValue) ? headerValue[0] : headerValue;
}

function getRequestBodyString(request: FastifyRequest): string {
  if (request.body === undefined) {
    return "";
  }

  return JSON.stringify(request.body);
}

async function verifyInternalAuth(
  app: FastifyInstance,
  internalServiceSecret: string,
): Promise<void> {
  app.addHook("preHandler", async (request: FastifyRequest, reply: FastifyReply) => {
    if (EXEMPT_PATHS.has(request.url.split("?")[0] ?? request.url)) {
      return;
    }

    const signature = getHeaderValue(request.headers[INTERNAL_SIGNATURE_HEADER]);
    const timestamp = getHeaderValue(request.headers[INTERNAL_TIMESTAMP_HEADER]);

    if (!signature || !timestamp) {
      reply.code(401).send({ error: "error.internal_auth_missing" });
      return reply;
    }

    const isValid = verifyInternalSignature(internalServiceSecret, {
      signature,
      timestamp,
      method: request.method,
      path: request.url,
      body: getRequestBodyString(request),
    });

    if (!isValid) {
      reply.code(401).send({ error: "error.internal_auth_invalid" });
      return reply;
    }
  });
}

export { verifyInternalAuth };
