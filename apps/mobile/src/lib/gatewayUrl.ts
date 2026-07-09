import { Platform } from "react-native";

// Android emulator can't reach the host machine via "localhost" (it has its
// own loopback) — 10.0.2.2 is the documented alias back to the host. iOS
// simulator and web both share the host's localhost directly. Shared
// between the tRPC client and the auth client so they always agree on
// which gateway they're talking to.
export const GATEWAY_URL: string =
  Platform.select({
    android: "http://10.0.2.2:4000",
    default: "http://localhost:4000",
  }) ?? "http://localhost:4000";
