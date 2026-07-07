import {
  INTERNAL_SIGNATURE_HEADER,
  INTERNAL_TIMESTAMP_HEADER,
  signInternalRequest,
} from "./internalAuth.js";

const MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 200;

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type CallServiceOptions = {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
};

type ServiceCallResult<TResponse> = {
  status: number;
  data: TResponse;
};

class ServiceCallError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ServiceCallError";
    this.status = status;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status >= 500 && status <= 599;
}

// Shared by any service that calls another service internally (gateway ->
// core, gamification -> core, ...) — HMAC-signs each request per ADR-003
// and retries 5xx responses with exponential backoff.
async function callService<TResponse = unknown>(
  serviceBaseUrl: string,
  path: string,
  internalServiceSecret: string,
  options: CallServiceOptions = {},
): Promise<ServiceCallResult<TResponse>> {
  const method = options.method ?? "GET";
  const body = options.body === undefined ? "" : JSON.stringify(options.body);
  const url = new URL(path, serviceBaseUrl).toString();

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const timestamp = Date.now().toString();
    const signature = signInternalRequest(internalServiceSecret, {
      timestamp,
      method,
      path,
      body,
    });

    try {
      const response = await fetch(url, {
        method,
        headers: {
          // Only set Content-Type when there's an actual body — Fastify's
          // JSON body parser rejects an empty body if this header is
          // present (FST_ERR_CTP_EMPTY_JSON_BODY), which broke bodyless
          // calls like DELETE.
          ...(body === "" ? {} : { "Content-Type": "application/json" }),
          [INTERNAL_SIGNATURE_HEADER]: signature,
          [INTERNAL_TIMESTAMP_HEADER]: timestamp,
          ...options.headers,
        },
        body: body === "" ? undefined : body,
      });

      if (!response.ok) {
        if (isRetryableStatus(response.status) && attempt < MAX_ATTEMPTS) {
          lastError = new ServiceCallError(
            `Service call to ${url} failed with status ${response.status}`,
            response.status,
          );
          await sleep(BASE_BACKOFF_MS * 2 ** (attempt - 1));
          continue;
        }

        throw new ServiceCallError(
          `Service call to ${url} failed with status ${response.status}`,
          response.status,
        );
      }

      const data = (await response.json()) as TResponse;
      return { status: response.status, data };
    } catch (error) {
      if (error instanceof ServiceCallError) {
        throw error;
      }

      lastError = error;

      if (attempt < MAX_ATTEMPTS) {
        await sleep(BASE_BACKOFF_MS * 2 ** (attempt - 1));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Service call to ${url} failed after ${MAX_ATTEMPTS} attempts`);
}

export type { CallServiceOptions, HttpMethod, ServiceCallResult };
export { callService, ServiceCallError };
