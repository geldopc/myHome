import type { AppRouter } from "@myhome/api-types";
import { httpBatchLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { getStoredToken } from "./authClient";
import { GATEWAY_URL } from "./gatewayUrl";

export const trpc = createTRPCReact<AppRouter>();

// Integração tRPC client (Épico 8, P0). Google login now populates a real
// session (see authClient.ts) — its bearer token goes on every request
// here so the gateway's protectedProcedure context can resolve ctx.user.
// RN has no cookie jar, hence Bearer rather than a cookie header.
export function createTRPCClientLinks(gatewayUrl: string = GATEWAY_URL) {
  return [
    httpBatchLink({
      url: `${gatewayUrl}/trpc`,
      headers: async () => {
        const token = await getStoredToken();
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ];
}
