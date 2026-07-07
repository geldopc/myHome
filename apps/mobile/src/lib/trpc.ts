import type { AppRouter } from "@myhome/api-types";
import { httpBatchLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { Platform } from "react-native";

// Android emulator can't reach the host machine via "localhost" (it has its
// own loopback) — 10.0.2.2 is the documented alias back to the host. iOS
// simulator and web both share the host's localhost directly.
const DEV_GATEWAY_URL = Platform.select({
  android: "http://10.0.2.2:4000",
  default: "http://localhost:4000",
});

export const trpc = createTRPCReact<AppRouter>();

// Integração tRPC client (Épico 8, P0). Auth (Google nativo, Apple) isn't
// wired in yet — blocked on the same external OAuth console setup as
// Épico 2's gateway-side auth. Once a session exists, its cookie/token
// goes in this link's headers.
export function createTRPCClientLinks(
  gatewayUrl: string = DEV_GATEWAY_URL ?? "http://localhost:4000",
) {
  return [
    httpBatchLink({
      url: `${gatewayUrl}/trpc`,
    }),
  ];
}
